// SPDX-License-Identifier: MIT
import { grip, Swing, baseline } from './swing.js';
const modelUrl =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
export async function loadModel(signal) {
  const { PoseLandmarker, FilesetResolver } = await import('./vision/vision_bundle.mjs');
  const [files, response] = await Promise.all([
    FilesetResolver.forVisionTasks(new URL('./vision/wasm', import.meta.url).href),
    fetch(modelUrl, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' }),
  ]);
  if (!response.ok) throw Error('No model');
  const bytes = new Uint8Array(await response.arrayBuffer());
  const sha = await crypto.subtle.digest('SHA-256', bytes);
  if (
    Array.from(new Uint8Array(sha), (x) => x.toString(16).padStart(2, '0')).join('') !==
    '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a'
  )
    throw Error('Unexpected model');
  return PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetBuffer: bytes, delegate: 'CPU' },
    runningMode: 'VIDEO',
    numPoses: 1,
    minPoseDetectionConfidence: 0.5,
    minTrackingConfidence: 0.55,
  });
}
export function webcam({ $, notify, getShot, hit, read, save, onSet = () => {}, modelLoader = loadModel }) {
  const panel = $('liveCam'),
    video = panel.querySelector('video'),
    canvas = panel.querySelector('canvas'),
    ctx = canvas.getContext('2d'),
    arm = $('arm');
  let session = null,
    detector = null,
    tries = null;
  function phase(text) {
    if ($('phase').textContent !== text) $('phase').textContent = text;
  }
  function stop() {
    const active = session;
    session = null;
    detector = null;
    tries = null;
    if (!active) return;
    active.controller.abort();
    if (active.frame != null) {
      if (active.videoFrames) video.cancelVideoFrameCallback(active.frame);
      else cancelAnimationFrame(active.frame);
    }
    active.stream?.getTracks().forEach((track) => track.stop());
    video.srcObject = null;
    active.model?.close();
    panel.hidden = true;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    $('camera').textContent = 'Webcam';
  }
  function disarm(text = 'Ready for the next shot') {
    detector = null;
    tries = null;
    arm.textContent = 'Arm swing';
    phase(text);
  }
  function armShot() {
    if (!getShot() || !session?.stream) return;
    if (detector) {
      disarm('Swing cancelled');
      return;
    }
    detector = new Swing({ putt: !tries && getShot().putt, reference: read() || 1.12 });
    arm.textContent = tries ? 'Cancel practice' : 'Disarm';
    arm.blur();
  }
  function draw(pts, valid) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const color = valid ? '#86ffae' : '#ffd14c';
    ctx.lineWidth = 3;
    ctx.strokeStyle = color;
    for (const [i, j] of [
      [11, 12],
      [11, 13],
      [13, 15],
      [12, 14],
      [14, 16],
      [11, 23],
      [12, 24],
      [23, 24],
    ]) {
      const a = pts?.[i],
        b = pts?.[j];
      if (!(a?.visibility >= 0.48 && b?.visibility >= 0.48)) continue;
      ctx.beginPath();
      ctx.moveTo(a.x * canvas.width, a.y * canvas.height);
      ctx.lineTo(b.x * canvas.width, b.y * canvas.height);
      ctx.stroke();
    }
    for (const i of [15, 16]) {
      const p = pts?.[i];
      if (!(p?.visibility >= 0.48)) continue;
      ctx.beginPath();
      ctx.arc(p.x * canvas.width, p.y * canvas.height, 7, 0, 2 * Math.PI);
      ctx.fillStyle = '#fff';
      ctx.fill();
    }
  }
  function evaluate(pts, t) {
    const p = grip(pts, video.videoWidth / video.videoHeight);
    draw(pts, p);
    if (!detector) return;
    const setup = getShot();
    if (!setup) {
      disarm();
      return;
    }
    const before = detector.stage;
    const result = detector.frame(t, p);
    if (before === 'set' && detector.stage === 'ready') onSet();
    phase((tries ? 'Practice ' + (tries.length + 1) + '/3 · ' : '') + detector.message);
    if (!result) return;
    if (tries) {
      tries.push(result.reach);
      if (tries.length === 3) {
        save(baseline(tries));
        disarm('Calibrated · no strokes used');
      } else detector = new Swing();
      return;
    }
    const target = setup.goal;
    if (Math.abs(result.power - target) < (setup.putt ? 0.085 : 0.064)) result.power = target;
    disarm(result.tempo + ' · ' + Math.round(100 * result.power) + '%');
    hit(result);
  }
  async function open(practice = false) {
    stop();
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
      notify('Camera requires HTTPS and a supported browser. Swing still works.');
      return;
    }
    const active = (session = {
      controller: new AbortController(),
      videoFrames: !!video.requestVideoFrameCallback,
    });
    panel.hidden = false;
    arm.disabled = true;
    arm.textContent = 'Loading…';
    phase('Loading pose tracking…');
    $('camera').textContent = 'Stop cam';
    let step = 'model';
    try {
      const model = await modelLoader(active.controller.signal);
      if (session !== active) {
        model.close();
        return;
      }
      active.model = model;
      step = 'permission';
      phase('Allow camera access');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      if (session !== active) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      active.stream = stream;
      const fail = () => {
        if (session === active) {
          stop();
          notify('Camera stopped. Use Swing or reconnect.');
        }
      };
      stream.getVideoTracks()[0]?.addEventListener('ended', fail);
      video.srcObject = stream;
      await video.play();
      if (session !== active) return;
      arm.disabled = false;
      disarm('Frame hands, hips and shoulders');
      if (practice) {
        tries = [];
        armShot();
      }
      let last = -1,
        prev = -1;
      const next = () => {
        active.frame = active.videoFrames
          ? video.requestVideoFrameCallback(sample)
          : requestAnimationFrame(sample);
      };
      const sample = (t) => {
        if (session !== active) return;
        try {
          if (t - last > 32 && video.readyState >= 2 && prev !== video.currentTime) {
            last = t;
            prev = video.currentTime;
            arm.disabled = !getShot();
            evaluate(model.detectForVideo(video, t).landmarks[0], t);
          }
          if (session === active) next();
        } catch {
          fail();
        }
      };
      next();
    } catch (e) {
      if (session !== active) return;
      stop();
      notify(
        step === 'model'
          ? 'Tracking could not load. Check your connection and use Swing.'
          : e.name === 'NotAllowedError'
            ? 'Camera blocked. Allow it in site settings or use Swing.'
            : 'Camera unavailable. Close other camera apps or use Swing.',
      );
    }
  }
  $('camOff').onclick = stop;
  arm.onclick = armShot;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  window.addEventListener('pagehide', stop);
  return { open, stop, disarm, active: () => !!session, armed: () => !!detector };
}
