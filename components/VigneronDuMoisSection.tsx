"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { vigneronDuMoisService, VigneronDuMois } from "@/services/vigneron-du-mois.service"

function resolveHref(url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return "#"
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("/")) {
    return trimmed
  }
  return `https://${trimmed}`
}

export default function VigneronDuMoisSection() {
  const [config, setConfig] = useState<VigneronDuMois | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const data = await vigneronDuMoisService.getActive()
        if (!cancelled) setConfig(data)
      } catch (error) {
        console.error("Error fetching vigneron du mois:", error)
        if (!cancelled) setConfig(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) {
    return (
      <section className="py-10 px-4 bg-[#f7faf8]">
        <div className="max-w-7xl mx-auto grid gap-8 md:grid-cols-2 items-center">
          <Skeleton className="w-full h-72 rounded-2xl" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-11 w-40" />
          </div>
        </div>
      </section>
    )
  }

  if (!config) return null

  const heading = config.heading?.trim() || "Notre Vigneron du mois"
  const buttonLabel = config.buttonLabel?.trim() || "Découvrir"
  const href = resolveHref(config.buttonUrl || "")
  const hasLink = Boolean(config.buttonUrl?.trim())
  const isExternal = href.startsWith("http")

  return (
    <section className="py-10 px-4 bg-[#f7faf8]">
      <div className="max-w-7xl mx-auto grid gap-8 md:grid-cols-2 items-center">
        <div className="relative w-full aspect-[4/3] overflow-hidden rounded-2xl bg-gray-100">
          {config.imageUrl ? (
            <Image
              src={config.imageUrl}
              alt={heading}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-gray-400 text-sm">
              Image à venir
            </div>
          )}
        </div>

        <div className="space-y-5">
          <h2 className="text-2xl md:text-3xl font-bold text-[#318160]">
            {heading}
          </h2>
          {config.paragraph?.trim() && (
            <p className="text-lg text-[#3f4f44] whitespace-pre-line leading-relaxed">
              {config.paragraph}
            </p>
          )}
          {hasLink && (
            isExternal ? (
              <Button
                asChild
                className="bg-[#318160] hover:bg-[#1D6346] text-white px-6"
              >
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {buttonLabel}
                </a>
              </Button>
            ) : (
              <Button
                asChild
                className="bg-[#318160] hover:bg-[#1D6346] text-white px-6"
              >
                <Link href={href}>{buttonLabel}</Link>
              </Button>
            )
          )}
        </div>
      </div>
    </section>
  )
}
