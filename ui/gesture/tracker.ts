import {HandLandmarker,FilesetResolver} from '@mediapipe/tasks-vision'
import loader from '@mediapipe/tasks-vision/vision_wasm_internal.js?url'
import binary from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url'
import fallback from '@mediapipe/tasks-vision/vision_wasm_nosimd_internal.js?url'
import compat from '@mediapipe/tasks-vision/vision_wasm_nosimd_internal.wasm?url'
import model from './hand_landmarker.task?url'

export async function tracker(){
  const simd=await FilesetResolver.isSimdSupported()
  return HandLandmarker.createFromOptions({
    wasmLoaderPath:simd?loader:fallback,wasmBinaryPath:simd?binary:compat
  },{baseOptions:{modelAssetPath:model},runningMode:'VIDEO',numHands:1,
    minHandDetectionConfidence:.55,minTrackingConfidence:.5,minHandPresenceConfidence:.52})
}
