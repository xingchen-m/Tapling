using System;
using System.Runtime.InteropServices;
using System.Windows.Forms;

// 只读按下/松开标志，不解析键码。跨应用只提供节奏，左右落点交替生成。
sealed class TaplingInput : NativeWindow {
    [StructLayout(LayoutKind.Sequential)]
    struct Device {
        public ushort page, usage;
        public uint flags;
        public IntPtr target;
    }
    [DllImport("user32.dll")]
    static extern bool RegisterRawInputDevices(Device[] devices, uint count, uint size);
    [DllImport("user32.dll")]
    static extern uint GetRawInputData(IntPtr input, uint command, IntPtr data, ref uint size, uint header);
    [DllImport("user32.dll")]
    static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")]
    static extern uint GetWindowThreadProcessId(IntPtr window, out uint pid);

    readonly uint host;
    readonly IntPtr buffer = Marshal.AllocHGlobal(64);
    readonly uint header = (uint)(8 + 2 * IntPtr.Size);
    bool left;
    readonly string[] buttons = { "left", "right", "middle" };

    TaplingInput(uint pid) {
        host = pid;
        CreateHandle(new CreateParams { Parent = new IntPtr(-3) });
    }

    bool Register() {
        var devices = new[] {
            new Device { page = 1, usage = 6, flags = 0x100, target = Handle },
            new Device { page = 1, usage = 2, flags = 0x100, target = Handle }
        };
        return RegisterRawInputDevices(devices, 2, (uint)Marshal.SizeOf(typeof(Device)));
    }

    protected override void WndProc(ref Message message) {
        if (message.Msg == 0xff) ReadInput(message.LParam);
        base.WndProc(ref message);
    }

    void ReadInput(IntPtr raw) {
        uint size = 64;
        uint length = GetRawInputData(raw, 0x10000003, buffer, ref size, header);
        if (length > 64 || length < header + 8) return;
        int type = Marshal.ReadInt32(buffer);
        int offset = (int)header;
        int flags = Marshal.ReadInt16(buffer, offset + 4);
        if (type == 0 && flags == 0) return;
        uint pid;
        GetWindowThreadProcessId(GetForegroundWindow(), out pid);
        if (type == 1) {
            if (pid == host || (Marshal.ReadInt16(buffer, offset + 2) & 1) != 0) return;
            left = !left;
            Console.WriteLine(left ? @"{""type"":""keyDown"",""zone"":""leftMid""}" :
                                     @"{""type"":""keyDown"",""zone"":""rightMid""}");
            // Windows 只提供敲击节奏，单次触发后即释放，避免双爪一直按下。
            Console.WriteLine(@"{""type"":""keyUp""}");
        } else if (type == 0) {
            for (int i = 0; i < 6; i++)
                if ((flags & (1 << i)) != 0)
                    Console.WriteLine(@"{{""type"":""{0}"",""button"":""{1}""}}",
                        i % 2 == 0 ? "mouseDown" : "mouseUp", buttons[i / 2]);
            if ((flags & 0x400) != 0)
                Console.WriteLine(@"{{""type"":""wheel"",""dy"":{0}}}", Marshal.ReadInt16(buffer, offset + 6));
        }
    }

    static void Main(string[] args) {
        uint pid;
        if (args.Length == 0 || !uint.TryParse(args[args.Length - 1], out pid)) return;
        var input = new TaplingInput(pid);
        if (!input.Register()) return;
        Console.WriteLine(@"{""permission"":""granted""}");
        if (args.Length == 1) {
            // 父进程异常退出时管道会关闭，避免留下后台监听。
            System.Threading.ThreadPool.QueueUserWorkItem(delegate { Console.ReadLine(); Environment.Exit(0); });
            Application.Run();
        }
        input.DestroyHandle();
        Marshal.FreeHGlobal(input.buffer);
    }
}
