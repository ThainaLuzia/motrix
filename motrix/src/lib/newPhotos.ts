import { useEffect, useRef, useState } from 'react'
import { isAllowedPhoto } from '../services/parts.ts'

export interface NewPhoto {
  id: string
  file: File
  /** URL temporária (object URL) usada só para a pré-visualização. */
  url: string
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** Fotos escolhidas no computador e ainda não enviadas; cuida das object URLs de pré-visualização. */
export function useNewPhotos() {
  const [photos, setPhotos] = useState<NewPhoto[]>([])
  const [error, setError] = useState('')
  const photosRef = useRef<NewPhoto[]>([])

  useEffect(() => {
    photosRef.current = photos
  }, [photos])

  // Libera as URLs de pré-visualização quando o componente sai da tela.
  useEffect(() => {
    return () => photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.url))
  }, [])

  function add(files: File[]) {
    const images = files.filter(isAllowedPhoto)
    const rejected = files.length - images.length
    setError(
      rejected > 0
        ? `${rejected} ${rejected === 1 ? 'arquivo ignorado' : 'arquivos ignorados'}: use PNG, JPG ou WEBP de até 5 MB.`
        : '',
    )
    if (images.length === 0) return
    setPhotos((current) => [
      ...current,
      ...images.map((file) => ({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file) })),
    ])
  }

  /** Remove a foto se ela for nova; devolve false se o id não for de uma foto nova. */
  function remove(id: string) {
    const photo = photos.find((p) => p.id === id)
    if (!photo) return false
    URL.revokeObjectURL(photo.url)
    setPhotos((current) => current.filter((p) => p.id !== id))
    return true
  }

  function reset() {
    photos.forEach((photo) => URL.revokeObjectURL(photo.url))
    setPhotos([])
    setError('')
  }

  return { photos, error, add, remove, reset }
}
