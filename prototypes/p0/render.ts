// Bongo Cat Mver, mode1_standard.cpp + catfunc.cpp::drawline. See mver/LICENSE.
import { edgeStrip, rightHand, type Point } from './arm'
import { decoration } from './mver/config.json'

export type Sprites = Record<string, HTMLImageElement | HTMLCanvasElement>
export type Skin = { images: Sprites; ink: number[]; armCoat?: HTMLCanvasElement }
type Paint = (points: Point[], strip: boolean, texture: string | null, alpha: number, box: ReturnType<typeof bounds>) => void

function bounds(points: Point[]) {
  let x = Infinity, y = Infinity, r = -Infinity, b = -Infinity
  for (const p of points) {
    x = Math.min(x, p[0])
    y = Math.min(y, p[1])
    r = Math.max(r, p[0])
    b = Math.max(b, p[1])
  }
  return { x, y, width: r - x, height: b - y }
}

// SFML 的 Sprite/ConvexShape 按包围盒铺纹理，TriangleStrip 原样提交。
function webgl(gl: WebGLRenderingContext, { images, ink, armCoat }: Skin): Paint {
  const program = gl.createProgram()!
  function attach(type: number, source: string) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader)!)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER, `
    attribute vec2 position;
    uniform vec2 size;
    uniform vec4 rect;
    varying vec2 uv;
    void main() {
      gl_Position = vec4((position / size * 2.0 - 1.0) * vec2(1., -1.), 0., 1.);
      uv = (position - rect.xy) / rect.zw;
    }`)
  attach(gl.FRAGMENT_SHADER, `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D image;
    uniform vec4 color;
    void main() {
      gl_FragColor = color.a > 0. ? color : texture2D(image, uv);
    }`)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program)!)
  gl.useProgram(program)
  gl.enable(gl.BLEND)
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
  gl.uniform2f(gl.getUniformLocation(program, 'size'), gl.drawingBufferWidth, gl.drawingBufferHeight)
  const color = gl.getUniformLocation(program, 'color')
  const rect = gl.getUniformLocation(program, 'rect')
  const position = gl.getAttribLocation(program, 'position')
  gl.enableVertexAttribArray(position)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  const vertices = new Float32Array(52 * 2)
  gl.bufferData(gl.ARRAY_BUFFER, vertices.byteLength, gl.DYNAMIC_DRAW)
  const textures = new Map<string, WebGLTexture>()
  const [r, g, b] = ink.map(n => n / 255)
  function bind(name: string) {
    const cached = textures.get(name)
    if (cached) return gl.bindTexture(gl.TEXTURE_2D, cached)
    const texture = gl.createTexture()!
    textures.set(name, texture)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    const filter = name === 'arm' ? gl.NEAREST : gl.LINEAR
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const image = name === 'arm' && armCoat ? armCoat : images[name]
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
  }
  return (points, strip, texture, alpha, { x, y, width, height }) => {
    if (texture) bind(texture)
    // 桃桃的毛色固定在身体坐标中，手臂伸缩时肩根两侧采到同一颜色。
    if (texture === 'arm' && armCoat) gl.uniform4f(rect, 0, 0, armCoat.width, armCoat.height)
    else gl.uniform4f(rect, x, y, width, height)
    gl.uniform4f(color, r, g, b, texture ? 0 : alpha)
    let count = 0
    function add(x: number, y: number) {
      vertices[count++] = x
      vertices[count++] = y
    }
    if (!strip) add(x + width / 2, y + height / 2)
    for (const p of points) add(p[0], p[1])
    if (!strip) add(points[0][0], points[0][1])
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices.subarray(0, count))
    gl.drawArrays(strip ? gl.TRIANGLE_STRIP : gl.TRIANGLE_FAN, 0, count / 2)
  }
}

// 禁用 WebGL 的浏览器复用同一组顶点和图层，边缘抗锯齿由 Canvas 2D 处理。
function canvas2d(c: CanvasRenderingContext2D, { images, ink, armCoat }: Skin): Paint {
  return (points, strip, texture, alpha, { x, y, width, height }) => {
    c.save()
    c.globalAlpha = alpha
    c.beginPath()
    if (strip) {
      for (let i = 0; i < points.length; i += 2) c.lineTo(...points[i])
      for (let i = points.length - 1; i > 0; i -= 2) c.lineTo(...points[i])
    } else for (const p of points) c.lineTo(...p)
    if (texture) {
      c.clip()
      c.imageSmoothingEnabled = texture !== 'arm'
      if (texture === 'arm' && armCoat) c.drawImage(armCoat, 0, 0)
      else c.drawImage(images[texture], x, y, width, height)
    } else {
      c.fillStyle = 'rgb(' + ink.join(',') + ')'
      c.fill()
    }
    c.restore()
  }
}

function surface(canvas: HTMLCanvasElement, skin: Skin) {
  const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: true })
  if (gl) return { paint: webgl(gl, skin), clear: () => gl.clear(gl.COLOR_BUFFER_BIT) }
  const c = canvas.getContext('2d')!
  return { paint: canvas2d(c, skin), clear: () => c.clearRect(0, 0, canvas.width, canvas.height) }
}

export function renderer(original: HTMLCanvasElement, base: Skin, peach: HTMLCanvasElement, skin: Skin) {
  const left = surface(original, base)
  const right = surface(peach, skin)
  function paint(points: Point[], strip: boolean, texture: string | null, alpha: number) {
    const box = bounds(points)
    left.paint(points, strip, texture, alpha, box)
    right.paint(points, strip, texture, alpha, box)
  }
  function sprite(name: string, x = 0, y = 0, scale = 1) {
    const w = base.images[name].width * scale, h = base.images[name].height * scale
    paint([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], false, name, 1)
  }
  function cap([x, y]: Point, radius: number, alpha: number) {
    // sf::CircleShape 的默认边数为 30。
    const points: Point[] = []
    for (let i = 0; i < 30; i++) {
      const t = i * 2 * Math.PI / 30 - Math.PI / 2
      points.push([x + Math.cos(t) * radius, y + Math.sin(t) * radius])
    }
    paint(points, false, null, alpha)
  }
  function line(points: Point[], width: number, alpha: number) {
    cap(points[0], width / 2, alpha)
    paint(edgeStrip(points, width), true, null, alpha)
    cap(points[25], (width - 25 * .08) / 2, alpha)
  }
  return (fx: number, fy: number, buttons: string[], keys: number[], hand: number, face: number) => {
    left.clear()
    right.clear()
    sprite('mousebg')
    const { points, mouseX, mouseY } = rightHand(fx, fy)
    sprite('mouse', mouseX, mouseY, decoration.scalar[0])
    for (const name of buttons) sprite(name, mouseX, mouseY, decoration.scalar[0])
    paint(points, false, 'arm', 1)
    line(points, 7, 77 / 255)
    line(points, 6, 1)
    for (const i of keys) sprite('keyboard/' + i)
    sprite(hand === -1 ? 'up' : 'hand/' + hand)
    if (face !== -1) sprite('face/' + face)
  }
}
