import { useEffect, useRef, useState } from 'react'

const vertex = `
attribute vec2 corner;
varying vec2 at;
void main() {
  at = vec2(corner.x + 1.0, 1.0 - corner.y) / 2.0;
  gl_Position = vec4(corner, 0.0, 1.0);
}`

// The video is ink on white. Turn the white into transparency and keep the ink.
const fragment = `
precision mediump float;
uniform sampler2D frame;
varying vec2 at;
void main() {
  vec3 color = texture2D(frame, at).rgb;
  float ink = 1.0 - min(color.r, min(color.g, color.b));
  vec3 tint = clamp((color - (1.0 - ink)) / max(ink, 0.001), 0.0, 1.0);
  float alpha = clamp((ink - 0.03) / 0.97, 0.0, 1.0);
  gl_FragColor = vec4(tint * alpha, alpha);
}`

/** Returns a function that draws the current video frame, or null without WebGL. */
function createPainter(canvas: HTMLCanvasElement, video: HTMLVideoElement) {
  const gl = canvas.getContext('webgl')
  const program = gl?.createProgram()
  if (!gl || !program) return null
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'corner')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  return () => {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    return !gl.isContextLost()
  }
}

/** Pines and flying cranes. A still image stands in until the video plays, and for reduced motion. */
export default function Scenery() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [moving, setMoving] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const video = videoRef.current
    if (!canvas || !video) return
    const paint = createPainter(canvas, video)
    if (!paint) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let request = 0
    let lastTime = -1
    const tick = () => {
      if (video.readyState >= 2 && video.currentTime !== lastTime) {
        lastTime = video.currentTime
        setMoving(paint())
      }
      request = requestAnimationFrame(tick)
    }
    const sync = () => {
      cancelAnimationFrame(request)
      if (reduced.matches) {
        video.pause()
        setMoving(false)
      } else {
        video.play().catch(() => {})
        tick()
      }
    }
    sync()
    reduced.addEventListener('change', sync)
    return () => {
      cancelAnimationFrame(request)
      reduced.removeEventListener('change', sync)
    }
  }, [])

  return <div className="scenery" aria-hidden="true">
    <video ref={videoRef} src="/hero-cranes.mp4" muted loop playsInline preload="auto" tabIndex={-1}/>
    <img src="/hero-cranes.webp" alt="" hidden={moving}/>
    <canvas ref={canvasRef} width={1920} height={720} hidden={!moving}/>
  </div>
}
