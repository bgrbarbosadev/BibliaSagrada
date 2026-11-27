import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

const FILE_NAME = 'biblia.png'

export function canShareImage(): boolean {
  if (Capacitor.isNativePlatform()) return true
  const file = new File([], FILE_NAME, { type: 'image/png' })
  return !!navigator.canShare?.({ files: [file] })
}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export async function sendShare(blob: Blob, text: string) {
  // o WebView do Android não tem navigator.share: usa o menu nativo
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.writeFile({ path: FILE_NAME, data: await toBase64(blob), directory: Directory.Cache })
    await Share.share({ text, files: [uri] })
    return
  }
  await navigator.share({ files: [new File([blob], FILE_NAME, { type: 'image/png' })], text })
}

export function downloadImage(url: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = FILE_NAME
  link.click()
}
