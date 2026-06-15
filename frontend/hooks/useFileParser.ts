import { useState } from 'react'

export function useFileParser() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const parseFile = async (file: File): Promise<string | null> => {
    setIsLoading(true)
    setError(null)
    try {
      if (file.name.endsWith('.txt')) {
        return await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = (e) => resolve(e.target?.result as string)
          reader.onerror = () => reject(new Error('Failed to read text file'))
          reader.readAsText(file)
        })
      }
      if (file.name.endsWith('.pdf')) {
        const pdfjsLib = await import('pdfjs-dist')
        pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`
        const arrayBuffer = await file.arrayBuffer()
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
        let text = ''
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i)
          const content = await page.getTextContent()
          // @ts-ignore
          const pageText = content.items.map((item) => item.str || '').join(' ')
          text += pageText + '\n'
        }
        return text
      }
      if (file.name.endsWith('.docx') || file.name.endsWith('.doc')) {
        const mammoth = await import('mammoth')
        const arrayBuffer = await file.arrayBuffer()
        const result = await mammoth.extractRawText({ arrayBuffer })
        return result.value
      }
      setError('Unsupported file type')
      return null
    } catch (e) {
      console.error(e)
      setError('Could not read file. Please try again.')
      return null
    } finally {
      setIsLoading(false)
    }
  }

  return { parseFile, isLoading, error }
}
