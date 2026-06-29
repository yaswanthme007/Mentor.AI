'use client';

import { memo } from 'react';
import { Handle, Position, type NodeProps } from 'reactflow';

export interface ConceptNodeData {
  title: string;
  shortDescription: string;
}

// Inline styles are intentional here — avoids Tailwind/ReactFlow class-order conflicts
function ConceptNode({ data, selected }: NodeProps<ConceptNodeData>) {
  return (
    <div
      style={{
        width: 220,
        borderRadius: 14,
        background: selected ? 'rgba(13,148,136,0.03)' : '#FFFFFF',
        padding: '12px 14px 11px',
        borderTopWidth: 1,
        borderRightWidth: 1,
        borderBottomWidth: 1,
        borderLeftWidth: 4,
        borderStyle: 'solid',
        borderColor: selected ? '#0D9488' : '#E7E5E4',
        borderLeftColor: '#0D9488',
        boxShadow: selected
          ? '0 0 0 3px rgba(13,148,136,0.14), 0 4px 16px rgba(0,0,0,0.07)'
          : '0 1px 4px rgba(0,0,0,0.06)',
        transition: 'box-shadow 0.2s, border-color 0.2s, background 0.2s',
        cursor: 'pointer',
        userSelect: 'none',
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        style={{
          background: '#0D9488',
          width: 8,
          height: 8,
          border: '2px solid #ffffff',
          top: -5,
        }}
      />

      <p
        style={{
          fontFamily: 'var(--font-fraunces), serif',
          fontSize: 13,
          fontWeight: 600,
          color: '#1C1917',
          lineHeight: 1.3,
          marginBottom: 5,
        }}
      >
        {data.title}
      </p>
      <p
        style={{
          fontFamily: 'var(--font-jakarta), sans-serif',
          fontSize: 11,
          color: '#78716C',
          lineHeight: 1.45,
          margin: 0,
        }}
      >
        {data.shortDescription}
      </p>

      <Handle
        type="source"
        position={Position.Bottom}
        style={{
          background: '#0D9488',
          width: 8,
          height: 8,
          border: '2px solid #ffffff',
          bottom: -5,
        }}
      />
    </div>
  );
}

export default memo(ConceptNode);
