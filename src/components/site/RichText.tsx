import { RichText as Lexical } from '@payloadcms/richtext-lexical/react'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import React from 'react'

export function RichText({ data }: { data: unknown }) {
  if (!data || typeof data !== 'object' || !('root' in (data as object))) return null
  return (
    <div className="prose-b">
      <Lexical data={data as SerializedEditorState} />
    </div>
  )
}
