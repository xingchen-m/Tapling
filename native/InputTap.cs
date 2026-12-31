using System;
using System.Runtime.InteropServices;
using System.Windows.Forms;

// 物理键位仅在本进程映射到粗分区。字母和数字显示需单独开启。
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
    static extern uint MapVirtualKeyW(uint code, uint mapType);
    [DllImport("user32.dll")]
    static extern uint GetWindowThreadProcessId(IntPtr window, out uint pid);

    readonly uint host;
    readonly IntPtr buffer = Marshal.AllocHGlobal(64);
    readonly uint header = (uint)(8 + 2 * IntPtr.Size);
    bool movement, game, scroll, letters;
    readonly bool[] held = new bool[512];
    long lastMove;
    long copiedAt, pairedAt;
    // Only emit a one-shot animation cue after two shortcut pairs.
    bool Copier(int code) {
        if (!held[29] && !held[285]) return false;
        long now = System.Diagnostics.Stopwatch.GetTimestamp();
        long limit = System.Diagnostics.Stopwatch.Frequency * 4;
        if (code == 46) copiedAt = now;
        if (code != 47 || copiedAt == 0 || now - copiedAt > limit) return false;
        copiedAt = 0;
        bool play = pairedAt != 0 && now - pairedAt < limit;
        pairedAt = play ? 0 : now;
        return play;
    }
    double dx, dy;

    static string Zone(int code) {
        if (code == 57) return "space";
        if (code == 28) return "enter";
        if (code == 14 || code == 83) return "backspace";
        if (code == 42 || code == 54 || code == 29 || code == 56) return "mod";
        if (code <= 6 || (code >= 15 && code <= 20) || code == 41) return "leftTop";
        if (code <= 13 || (code >= 21 && code <= 27)) return "rightTop";
        if (code >= 30 && code <= 34) return "leftMid";
        if (code >= 35 && code <= 40) return "rightMid";
        if (code >= 44 && code <= 48) return "leftBot";
        if ((code >= 49 && code <= 53) || code == 72 || code == 75 || code == 77 || code == 80) return "rightBot";
        return null;
    }
    string GameKey(int code) {
        if (letters) {
            if (code >= 2 && code <= 11) return "Digit" + "1234567890"[code - 2];
            if (code >= 16 && code <= 25) return "Key" + "QWERTYUIOP"[code - 16];
            if (code >= 30 && code <= 38) return "Key" + "ASDFGHJKL"[code - 30];
            if (code >= 44 && code <= 50) return "Key" + "ZXCVBNM"[code - 44];
        }
        switch (code) {
            case 1: return "Escape";
            case 17: return "KeyW";
            case 30: return "KeyA";
            case 31: return "KeyS";
            case 32: return "KeyD";
            case 72: return "ArrowUp";
            case 75: return "ArrowLeft";
            case 77: return "ArrowRight";
            case 80: return "ArrowDown";
            case 57: return "Space";
            default: return null;
        }
    }
    void Move(int offset) {
        dx += Marshal.ReadInt32(buffer, offset + 12);
        dy += Marshal.ReadInt32(buffer, offset + 16);
        long now = System.Diagnostics.Stopwatch.GetTimestamp();
        if (now - lastMove < System.Diagnostics.Stopwatch.Frequency / 62) return;
        lastMove = now;
        Console.WriteLine(string.Format(System.Globalization.CultureInfo.InvariantCulture,
            @"{{""type"":""mouseMove"",""nx"":{0},""ny"":{1}}}", Math.Tanh(dx / 22), Math.Tanh(dy / 22)));
        dx = dy = 0;
    }
    readonly string[] buttons = { "left", "right", "middle" };

    TaplingInput(uint pid) {
        host = pid;
        CreateHandle(new CreateParams { Parent = new IntPtr(-3) });
    }

    bool Register(string[] args) {
        var devices = new Device[2];
        uint count = 0;
        if (Array.IndexOf(args, "--no-keys") < 0)
            devices[count++] = new Device { page = 1, usage = 6, flags = 0x100, target = Handle };
        if (Array.IndexOf(args, "--no-mouse") < 0)
            devices[count++] = new Device { page = 1, usage = 2, flags = 0x100, target = Handle };
        return count > 0 && RegisterRawInputDevices(devices, count, (uint)Marshal.SizeOf(typeof(Device)));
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
        if (type == 0) {
            if (movement && length >= header + 20 && (Marshal.ReadInt16(buffer, offset) & 1) == 0 &&
                (Marshal.ReadInt32(buffer, offset + 12) != 0 || Marshal.ReadInt32(buffer, offset + 16) != 0)) Move(offset);
            if (flags == 0) return;
        }
        uint pid;
        GetWindowThreadProcessId(GetForegroundWindow(), out pid);
        if (type == 1) {
            int keyFlags = Marshal.ReadInt16(buffer, offset + 2);
            int vk = Marshal.ReadInt16(buffer, offset + 6);
            int code = Marshal.ReadInt16(buffer, offset);
            // Some input sources only supply a virtual key. Keep hardware scans
            // unchanged and never interpret Unicode packets as physical keys.
            if (code == 0 && vk > 0 && vk < 255 && vk != 0xe7) {
                uint scan = MapVirtualKeyW((uint)vk, 4);
                if ((scan >> 8) == 0xe0) keyFlags |= 2;
                code = (int)(scan & 255);
            }
            if (code < 1 || code >= 256) return;
            bool pad = game && letters && vk >= 96 && vk <= 105;
            string zone = pad ? "rightTop" : Zone(code);
            if (zone == null) return;
            int id = code + ((keyFlags & 2) != 0 ? 256 : 0);
            bool up = (keyFlags & 1) != 0;
            bool previous = held[id];
            if ((up && !previous) || (!up && pid == host)) return;
            held[id] = !up;
            // 数字小键盘与方向键共用扫描码，后者带 E0。
            string name = pad ? "Digit" + (vk - 96) : game && (code < 72 || (keyFlags & 2) != 0) ? GameKey(code) : null;
            string label = name == null ? "" : @",""gameKey"":""" + name + @"""";
            if (!up && !previous && Copier(code)) label += @",""copier"":true";
            Console.WriteLine(@"{{""type"":""{0}"",""zone"":""{1}""{2}{3}}}", up ? "keyUp" : "keyDown",
                zone, label, previous && !up ? @",""repeat"":true" : "");
        } else if (type == 0) {
            for (int i = 0; i < 6; i++)
                if ((flags & (1 << i)) != 0)
                    Console.WriteLine(@"{{""type"":""{0}"",""button"":""{1}""}}",
                        i % 2 == 0 ? "mouseDown" : "mouseUp", buttons[i / 2]);
            if (scroll && (flags & 0x400) != 0)
                Console.WriteLine(@"{{""type"":""wheel"",""dy"":{0}}}", Marshal.ReadInt16(buffer, offset + 6));
        }
    }

    static void Main(string[] args) {
        uint pid;
        if (args.Length == 0 || !uint.TryParse(args[0], out pid)) return;
        var input = new TaplingInput(pid);
        input.scroll = Array.IndexOf(args, "--no-scroll") < 0;
        if (!input.Register(args)) return;
        Console.WriteLine(@"{""permission"":""granted""}");
        input.letters = Array.IndexOf(args, "--letters") >= 0;
        input.game = Array.IndexOf(args, "--game") >= 0;
        input.movement = Array.IndexOf(args, "--movement") >= 0;
        if (Array.IndexOf(args, "--check") < 0) {
            // 父进程异常退出时管道会关闭，避免留下后台监听。
            System.Threading.ThreadPool.QueueUserWorkItem(delegate { Console.ReadLine(); Environment.Exit(0); });
            Application.Run();
        }
        input.DestroyHandle();
        Marshal.FreeHGlobal(input.buffer);
    }
}
