import { useEffect, useRef } from 'react'
import './SilkBackground.css'

const vertexShaderSource = `#version 300 es
in vec2 aPosition;

void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`

const fragmentShaderSource = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform float uTime;
uniform vec3 uPointer;
uniform vec3 uClick;
out vec4 outColor;

float noise(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec2 bend(vec2 uv) {
  vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);
  vec2 delta = (uv - uPointer.xy) * aspect;
  float touch = uPointer.z * exp(-dot(delta, delta) * 14.0);
  uv -= normalize(delta + vec2(0.0001)) * sin(length(delta) * 25.0 - uTime * 2.0) * touch * 0.012;

  vec2 clickDelta = (uv - uClick.xy) * aspect;
  float distanceToClick = length(clickDelta);
  float click = exp(-uClick.z * 2.4) * exp(-abs(distanceToClick - uClick.z * 0.28) * 24.0);
  uv += normalize(clickDelta + vec2(0.0001)) * click * 0.012;
  return uv;
}

float silk(vec2 uv) {
  uv *= 1.15;
  uv.y += 0.03 * sin(8.0 * uv.x - uTime);
  return 0.6 + 0.4 * sin(
    5.0 * (uv.x + uv.y + cos(3.0 * uv.x + 5.0 * uv.y) + 0.02 * uTime)
    + sin(20.0 * (uv.x + uv.y - 0.1 * uTime))
  );
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float pattern = silk(bend(uv));
  float xSlope = silk(bend(uv + vec2(1.5 / uResolution.x, 0.0))) - pattern;
  float ySlope = silk(bend(uv + vec2(0.0, 1.5 / uResolution.y))) - pattern;
  vec3 normal = normalize(vec3(-xSlope * 260.0, -ySlope * 260.0, 1.0));

  vec2 pointerOffset = uPointer.xy - 0.5;
  vec3 light = normalize(vec3(-0.55 + pointerOffset.x * 0.7, 0.7 - pointerOffset.y * 0.7, 0.85));
  vec3 halfway = normalize(light + vec3(0.0, 0.0, 1.0));
  float relief = 1.0 + (dot(normal, light) - light.z) * 1.2;
  float folds = smoothstep(0.18, 0.92, pattern);
  float gloss = pow(max(dot(normal, halfway), 0.0), 42.0) * smoothstep(0.25, 0.85, pattern);
  float ridge = pow(folds, 5.0);
  vec3 fabric = vec3(0.32, 0.15, 1.0) * (0.18 + folds * 0.62) * relief;
  vec3 sheen = vec3(0.85, 0.8, 1.0) * (gloss * 0.8 + ridge * 0.2);
  float grain = (noise(gl_FragCoord.xy + floor(uTime * 24.0)) - 0.5) * 0.018;
  vec3 color = clamp(fabric + sheen + grain, 0.0, 1.0);

  outColor = vec4(color, 1.0);
}`

function createShader(gl, type, source) {
  const shader = gl.createShader(type)
  if (!shader) return null

  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader

  console.error('Silk background shader failed to compile:', gl.getShaderInfoLog(shader))
  gl.deleteShader(shader)
  return null
}

function createProgram(gl) {
  const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource)
  const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource)
  if (!vertexShader || !fragmentShader) {
    if (vertexShader) gl.deleteShader(vertexShader)
    if (fragmentShader) gl.deleteShader(fragmentShader)
    return null
  }

  const program = gl.createProgram()
  if (!program) {
    gl.deleteShader(vertexShader)
    gl.deleteShader(fragmentShader)
    return null
  }

  gl.attachShader(program, vertexShader)
  gl.attachShader(program, fragmentShader)
  gl.bindAttribLocation(program, 0, 'aPosition')
  gl.linkProgram(program)
  gl.deleteShader(vertexShader)
  gl.deleteShader(fragmentShader)

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Silk background program failed to link:', gl.getProgramInfoLog(program))
    gl.deleteProgram(program)
    return null
  }

  return program
}

export default function SilkBackground() {
  const containerRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return undefined

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      powerPreference: 'low-power'
    })
    if (!gl) {
      console.warn('WebGL2 is unavailable; using the CSS Silk background.')
      return undefined
    }

    const program = createProgram(gl)
    if (!program) return undefined

    gl.clearColor(0, 0, 0, 0)
    const vertexArray = gl.createVertexArray()
    const buffer = gl.createBuffer()
    if (!vertexArray || !buffer) {
      if (vertexArray) gl.deleteVertexArray(vertexArray)
      if (buffer) gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
      console.error('Silk background could not initialize its WebGL buffers.')
      return undefined
    }

    gl.bindVertexArray(vertexArray)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW
    )
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.useProgram(program)

    const resolutionLocation = gl.getUniformLocation(program, 'uResolution')
    const timeLocation = gl.getUniformLocation(program, 'uTime')
    const pointerLocation = gl.getUniformLocation(program, 'uPointer')
    const clickLocation = gl.getUniformLocation(program, 'uClick')
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const pointer = { x: 0.5, y: 0.5, active: 0 }
    const click = { x: 0.5, y: 0.5, time: -10 }
    let elapsed = 0
    let lastFrame = 0
    let frameId = 0
    let disposed = false

    function render(now) {
      frameId = 0
      if (disposed || document.hidden) return

      const delta = lastFrame ? Math.min((now - lastFrame) / 1000, 0.05) : 0
      lastFrame = now
      if (!reducedMotion) elapsed += delta * 0.5

      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(resolutionLocation, canvas.width, canvas.height)
      gl.uniform1f(timeLocation, elapsed)
      gl.uniform3f(pointerLocation, pointer.x, pointer.y, pointer.active)
      gl.uniform3f(clickLocation, click.x, click.y, elapsed - click.time)
      gl.drawArrays(gl.TRIANGLES, 0, 3)

      if (!reducedMotion) frameId = window.requestAnimationFrame(render)
    }

    function wake() {
      if (!frameId && !document.hidden) {
        frameId = window.requestAnimationFrame(render)
      }
    }

    function resize() {
      const width = Math.max(1, container.clientWidth)
      const height = Math.max(1, container.clientHeight)
      const pixelRatio = Math.min(
        window.devicePixelRatio || 1,
        1.5,
        Math.sqrt(1600000 / (width * height))
      )
      canvas.width = Math.max(1, Math.round(width * pixelRatio))
      canvas.height = Math.max(1, Math.round(height * pixelRatio))
      wake()
    }

    function onPointerMove(event) {
      if (reducedMotion) return
      const bounds = container.getBoundingClientRect()
      pointer.x = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width))
      pointer.y = 1 - Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height))
      pointer.active = 1
      wake()
    }

    function onPointerLeave() {
      pointer.active = 0
      wake()
    }

    function onPointerDown(event) {
      if (reducedMotion) return
      const bounds = container.getBoundingClientRect()
      click.x = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width))
      click.y = 1 - Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height))
      click.time = elapsed
      wake()
    }

    function onVisibilityChange() {
      if (document.hidden) {
        window.cancelAnimationFrame(frameId)
        frameId = 0
        lastFrame = 0
      } else {
        wake()
      }
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(container)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    document.addEventListener('pointerleave', onPointerLeave)
    document.addEventListener('visibilitychange', onVisibilityChange)
    resize()

    return () => {
      disposed = true
      window.cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('pointerleave', onPointerLeave)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      gl.deleteVertexArray(vertexArray)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    }
  }, [])

  return (
    <div ref={containerRef} className="silk-background" aria-hidden="true">
      <canvas ref={canvasRef} className="silk-background__canvas" />
    </div>
  )
}
