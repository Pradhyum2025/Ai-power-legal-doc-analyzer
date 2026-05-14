import { useEffect, useState } from 'react'
import { getDocuments, uploadDocument } from '../apis/documents.js'
import DocumentCard from '../components/dashboard/DocumentCard.jsx'
import UploadDocument from '../components/upload/UploadDocument.jsx'

export default function Documents() {
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [showUpload, setShowUpload] = useState(false)
  const [uploadingFile, setUploadingFile] = useState(null)
  const [uploadProgress, setUploadProgress] = useState(0)

  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        const res = await getDocuments()
        if (mounted) setDocs(res.data.allDocument || [])
      } catch (e) {
        if (mounted) setError(e?.response?.data?.message || e.message || 'Failed to load')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [])

  async function refresh() {
    setLoading(true)
    try {
      const res = await getDocuments()
      setDocs(res.data.allDocument || [])
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to load')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex-1 p-gutter lg:p-lg">
      <div className="mb-md flex items-center justify-between">
        <h2 className="font-headline-md text-headline-md">My Documents</h2>
        <div>
          <button
            type="button"
            onClick={() => setShowUpload(true)}
            className="px-md py-xs font-semibold rounded-lg bg-[#10B981] text-owhitehover:bg-[#10B981] transition-colors"
          >
            + Add Document
          </button>
        </div>
      </div>
      {error ? (
        <div className="rounded border border-error/40 bg-error/10 p-md text-error">{error}</div>
      ) : null}

      {!loading && docs.length === 0 ? (
        <p>No documents yet.</p>
      ) : (
        <div className="grid grid-cols-1 gap-md md:grid-cols-2 xl:grid-cols-3">
          {docs.map((d) => {
            const docId = d._id || d.id
            return (
              <DocumentCard
                key={docId}
                id={docId}
                title={d.filename}
                uploaded={d.updatedAt}
                status={d.status}
              />
            )
          })}
        </div>
      )}

      <UploadDocument
        isOpen={showUpload}
        onClose={() => setShowUpload(false)}
        uploadingFile={uploadingFile}
        uploadProgress={uploadProgress}
        onUpload={async (file, meta) => {
          // file: File object from UploadDocument, meta: { name, documentType, tags }
          try {
            setUploadingFile(file)
            setUploadProgress(0)

            const form = new FormData()
            form.append('file', file)
            form.append('filename', meta?.name || file.name)
            form.append('documentType', meta?.documentType || '')
            form.append('tags', JSON.stringify(meta?.tags || []))

            const resp = await uploadDocument(form, (progressEvent) => {
              if (!progressEvent || !progressEvent.loaded) return
              const percent = Math.round((progressEvent.loaded * 100) / (progressEvent.total || progressEvent.loaded))
              setUploadProgress(percent)
            })

            // refresh document list on success
            await refresh()

            return resp
          } catch (err) {
            console.error('Upload failed', err)
            throw err
          } finally {
            setUploadingFile(null)
            setUploadProgress(0)
          }
        }}
      />
    </main>
  )
}
