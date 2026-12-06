"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Loader2, ImageIcon, X, Save } from "lucide-react"
import DashboardLayout from "@/components/admin/DashboardLayout"
import { useAdmin } from "@/contexts/AdminContext"
import {
  vigneronDuMoisService,
  VigneronDuMois,
} from "@/services/vigneron-du-mois.service"
import toast from "react-hot-toast"
import { assertImageMinSide, getUploadErrorMessage } from "@/lib/image-upload"

export default function AdminVigneronDuMoisPage() {
  const { admin, isLoading } = useAdmin()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [deletingImage, setDeletingImage] = useState(false)
  const [config, setConfig] = useState<VigneronDuMois | null>(null)
  const [heading, setHeading] = useState("Notre Vigneron du mois")
  const [paragraph, setParagraph] = useState("")
  const [buttonLabel, setButtonLabel] = useState("Découvrir")
  const [buttonUrl, setButtonUrl] = useState("")
  const [isActive, setIsActive] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const load = async () => {
    try {
      setLoading(true)
      const data = await vigneronDuMoisService.getAdmin()
      setConfig(data)
      setHeading(data.heading || "Notre Vigneron du mois")
      setParagraph(data.paragraph || "")
      setButtonLabel(data.buttonLabel || "Découvrir")
      setButtonUrl(data.buttonUrl || "")
      setIsActive(!!data.isActive)
      setPreviewUrl(data.imageUrl || null)
      setSelectedFile(null)
    } catch (error) {
      console.error(error)
      toast.error("Erreur lors du chargement")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (admin) load()
  }, [admin])

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      await assertImageMinSide(file)
    } catch (err: any) {
      toast.error(err?.message || "Image trop petite")
      e.target.value = ""
      return
    }
    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      const updated = await vigneronDuMoisService.upsert({
        heading,
        paragraph,
        buttonLabel,
        buttonUrl,
        isActive,
      })
      setConfig(updated)

      if (selectedFile) {
        setUploading(true)
        const { imageUrl } = await vigneronDuMoisService.uploadImage(selectedFile)
        setPreviewUrl(imageUrl)
        setSelectedFile(null)
        setConfig((prev) => (prev ? { ...prev, imageUrl } : prev))
      }

      toast.success("Section enregistrée")
      await load()
    } catch (error) {
      console.error(error)
      toast.error(getUploadErrorMessage(error, "Erreur lors de l'enregistrement"))
    } finally {
      setSaving(false)
      setUploading(false)
    }
  }

  const handleDeleteImage = async () => {
    try {
      setDeletingImage(true)
      await vigneronDuMoisService.deleteImage()
      setPreviewUrl(null)
      setSelectedFile(null)
      setConfig((prev) => (prev ? { ...prev, imageUrl: "" } : prev))
      toast.success("Image supprimée")
    } catch (error) {
      console.error(error)
      toast.error("Erreur lors de la suppression de l'image")
    } finally {
      setDeletingImage(false)
    }
  }

  if (isLoading || !admin) {
    return (
      <DashboardLayout title="Vigneron du mois">
        <div className="flex items-center justify-center min-h-[40vh]">
          <Loader2 className="h-8 w-8 animate-spin text-[#318160]" />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title="Vigneron du mois">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Vigneron du mois</h1>
          <p className="text-gray-600 mt-1">
            Contenu affiché sur la page d&apos;accueil sous les régions.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Contenu de la section</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-[#318160]" />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
                  <div>
                    <Label htmlFor="isActive" className="text-base">Section active</Label>
                    <p className="text-sm text-gray-500">
                      Masquer la section sur le site si désactivée.
                    </p>
                  </div>
                  <Switch id="isActive" checked={isActive} onCheckedChange={setIsActive} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="heading">Titre</Label>
                  <Input
                    id="heading"
                    value={heading}
                    onChange={(e) => setHeading(e.target.value)}
                    placeholder="Notre Vigneron du mois"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="paragraph">Paragraphe</Label>
                  <Textarea
                    id="paragraph"
                    value={paragraph}
                    onChange={(e) => setParagraph(e.target.value)}
                    rows={6}
                    placeholder="Texte de présentation du vigneron du mois…"
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="buttonLabel">Texte du bouton</Label>
                    <Input
                      id="buttonLabel"
                      value={buttonLabel}
                      onChange={(e) => setButtonLabel(e.target.value)}
                      placeholder="Découvrir"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="buttonUrl">Lien du bouton</Label>
                    <Input
                      id="buttonUrl"
                      value={buttonUrl}
                      onChange={(e) => setButtonUrl(e.target.value)}
                      placeholder="https://… ou /experience/…"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <Label>Image</Label>
                  {previewUrl ? (
                    <div className="relative inline-block">
                      <img
                        src={previewUrl}
                        alt="Aperçu vigneron du mois"
                        className="h-48 w-auto max-w-full rounded-lg object-cover border"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute -top-2 -right-2 h-8 w-8"
                        onClick={handleDeleteImage}
                        disabled={deletingImage || !!selectedFile}
                      >
                        {deletingImage ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
                      </Button>
                    </div>
                  ) : (
                    <div className="flex h-48 w-full max-w-md items-center justify-center rounded-lg border border-dashed bg-gray-50">
                      <div className="text-center text-gray-500">
                        <ImageIcon className="mx-auto h-10 w-10 mb-2" />
                        <p className="text-sm">Aucune image</p>
                      </div>
                    </div>
                  )}
                  <Input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} />
                  {selectedFile && (
                    <p className="text-sm text-gray-500">
                      Nouveau fichier sélectionné : {selectedFile.name} (sera uploadé à l&apos;enregistrement)
                    </p>
                  )}
                </div>

                <div className="flex justify-end">
                  <Button
                    onClick={handleSave}
                    disabled={saving || uploading}
                    className="bg-[#318160] hover:bg-[#1D6346]"
                  >
                    {saving || uploading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="mr-2 h-4 w-4" />
                    )}
                    Enregistrer
                  </Button>
                </div>

                {config?.updatedAt && (
                  <p className="text-xs text-gray-400">
                    Dernière mise à jour : {new Date(config.updatedAt).toLocaleString("fr-FR")}
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
