import type { StyleCode } from './shareCopy.js'

// Explicit imports keep the server's asset allowlist static and each image lazy.
export const artwork = {
  SFED: {
    portrait: () => import('./art/sfed.webp?inline'),
    scene: () => import('./art/sfed-scene.webp?inline')
  },
  SFET: {
    portrait: () => import('./art/sfet.webp?inline'),
    scene: () => import('./art/sfet-scene.webp?inline')
  },
  SFVD: {
    portrait: () => import('./art/sfvd.webp?inline'),
    scene: () => import('./art/sfvd-scene.webp?inline')
  },
  SFVT: {
    portrait: () => import('./art/sfvt.webp?inline'),
    scene: () => import('./art/sfvt-scene.webp?inline')
  },
  SBED: {
    portrait: () => import('./art/sbed.webp?inline'),
    scene: () => import('./art/sbed-scene.webp?inline')
  },
  SBET: {
    portrait: () => import('./art/sbet.webp?inline'),
    scene: () => import('./art/sbet-scene.webp?inline')
  },
  SBVD: {
    portrait: () => import('./art/sbvd.webp?inline'),
    scene: () => import('./art/sbvd-scene.webp?inline')
  },
  SBVT: {
    portrait: () => import('./art/sbvt.webp?inline'),
    scene: () => import('./art/sbvt-scene.webp?inline')
  },
  LFED: {
    portrait: () => import('./art/lfed.webp?inline'),
    scene: () => import('./art/lfed-scene.webp?inline')
  },
  LFET: {
    portrait: () => import('./lfet.webp?inline'),
    scene: () => import('./conductor.webp?inline')
  },
  LFVD: {
    portrait: () => import('./art/lfvd.webp?inline'),
    scene: () => import('./art/lfvd-scene.webp?inline')
  },
  LFVT: {
    portrait: () => import('./art/lfvt.webp?inline'),
    scene: () => import('./art/lfvt-scene.webp?inline')
  },
  LBED: {
    portrait: () => import('./art/lbed.webp?inline'),
    scene: () => import('./art/lbed-scene.webp?inline')
  },
  LBET: {
    portrait: () => import('./art/lbet.webp?inline'),
    scene: () => import('./art/lbet-scene.webp?inline')
  },
  LBVD: {
    portrait: () => import('./art/lbvd.webp?inline'),
    scene: () => import('./art/lbvd-scene.webp?inline')
  },
  LBVT: {
    portrait: () => import('./art/lbvt.webp?inline'),
    scene: () => import('./art/lbvt-scene.webp?inline')
  }
} satisfies Record<StyleCode, Record<'portrait' | 'scene', () => Promise<{ default: string }>>>

export async function loadPortrait(code: string | undefined) {
  if (!code || !Object.hasOwn(artwork,code)) return {}
  const { default: src } = await artwork[code as StyleCode].portrait()
  return { [code]: src }
}
