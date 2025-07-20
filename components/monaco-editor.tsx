"use client"

import { useRef, useEffect, useState } from "react"
import * as monaco from "monaco-editor"
import { useTheme } from "next-themes" // Import useTheme

// Import Monaco Editor workers as URLs
import editorWorker from "monaco-editor/esm/vs/editor/editor.worker?url"
import jsonWorker from "monaco-editor/esm/vs/language/json/json.worker?url"
import cssWorker from "monaco-editor/esm/vs/language/css/css.worker?url"
import htmlWorker from "monaco-editor/esm/vs/language/html/html.worker?url"
import tsWorker from "monaco-editor/esm/vs/language/typescript/ts.worker?url"

// Configure Monaco Environment globally and only once
// This ensures the workers are correctly located before any Monaco editor instance is created.
if (typeof window !== "undefined" && !(self as any).MonacoEnvironment) {
  // console.log("MonacoEditor: Setting up MonacoEnvironment globally.")
  ;(self as any).MonacoEnvironment = {
    getWorkerUrl: (_moduleId: string, label: string) => {
      if (label === "json") {
        return jsonWorker
      }
      if (label === "css" || label === "scss" || label === "less") {
        return cssWorker
      }
      if (label === "html" || label === "handlebars" || label === "razor") {
        return htmlWorker
      }
      if (label === "typescript" || label === "javascript") {
        return tsWorker
      }
      // Default worker for other languages
      return editorWorker
    },
  }
}

interface MonacoEditorProps {
  value: string
  language?: string
  onChange: (value: string | undefined) => void
}

export default function MonacoEditor({ value, language, onChange }: MonacoEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null)
  const monacoInstance = useRef<monaco.editor.IStandaloneCodeEditor | null>(null)
  const { theme, resolvedTheme } = useTheme() // Get the current theme
  const [editorTheme, setEditorTheme] = useState("vs-dark");



  useEffect(() => {
    // console.log("MonacoEditor: useEffect - Initializing editor...")
    // console.log(`MonacoEditor: Current theme is ${theme} and resolvedTheme is ${resolvedTheme}`);
    if (editorRef.current) {
      try {
        monacoInstance.current = monaco.editor.create(editorRef.current, {
          value: value,
          language: language,
          theme: resolvedTheme === "dark" ? "vs-dark" : "vs-light", // Set theme based on app theme
          minimap: { enabled: false },
          automaticLayout: true, // Resizes with parent container
          scrollBeyondLastLine: false,
          readOnly: false,
          wordWrap: "on",
          folding: true,
        })

        monacoInstance.current.onDidChangeModelContent(() => {
          onChange(monacoInstance.current?.getValue())
        })
        // console.log("MonacoEditor: Editor created successfully.")
      } catch (error) {
        // console.error("MonacoEditor: Error creating editor instance:", error)
      }
    }

    return () => {
      // console.log("MonacoEditor: useEffect cleanup - Disposing editor...")
      monacoInstance.current?.dispose()
    }
  }, []) // Empty dependency array ensures this runs only once on mount

  useEffect(() => {
    if (monacoInstance.current) {
      // console.log(
      //   `MonacoEditor: Value or language prop changed. New value length: ${value.length}, New language: ${language}`,
      // )
      if (monacoInstance.current.getValue() !== value) {
        monacoInstance.current.setValue(value)
      }
      // Ensure language is set correctly when it changes
      monaco.editor.setModelLanguage(monacoInstance.current.getModel()!, language || "plaintext")
    }
  }, [value, language])

  // Effect to update Monaco theme when app theme changes
  useEffect(() => {
    if (monacoInstance.current) {
      // console.log(`MonacoEditor: App theme changed to ${theme}. Updating editor theme.`)
      monaco.editor.setTheme(resolvedTheme === "dark" ? "vs-dark" : "vs-light")
    }
  }, [theme]) // Re-run when 'theme' changes

  return <div ref={editorRef} className="w-full h-full" />
}
