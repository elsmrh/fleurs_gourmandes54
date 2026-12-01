"use client"

import { useState, useEffect } from "react"
import Image from "next/image"

const FALLBACK_IMAGE = "/images/bouquet-classique.jpg"

interface ServiceImageProps {
  src: string | null | undefined
  alt: string
  sizes: string
  priority?: boolean
  className?: string
}

/**
 * Composant image produit résilient : bascule automatiquement sur le visuel de secours
 * si le fichier uploadé est absent ou inaccessible, et se resynchronise si la prop `src` change.
 */
export default function ServiceImage({
  src,
  alt,
  sizes,
  priority = false,
  className = "object-cover",
}: ServiceImageProps) {
  const initialSrc = src && src.trim().length > 0 ? src : FALLBACK_IMAGE
  const [imgSrc, setImgSrc] = useState(initialSrc)

  useEffect(() => {
    setImgSrc(initialSrc)
  }, [initialSrc])

  return (
    <Image
      src={imgSrc}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      onError={() => {
        if (imgSrc !== FALLBACK_IMAGE) {
          setImgSrc(FALLBACK_IMAGE)
        }
      }}
      className={className}
    />
  )
}
