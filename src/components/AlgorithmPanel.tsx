import { useState } from 'react'
import { ChevronDown, Code2, Cpu } from 'lucide-react'

interface Props {
  name: string
  input: string
  operation: string
  steps: string[]
  time: string
  space: string
  code: string
}

export function AlgorithmPanel({ name, input, operation, steps, time, space, code }: Props) {
  const [open, setOpen] = useState(false)

  return (
    <div className="algorithm-panel">
      <button
        type="button"
        className="algorithm-toggle"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span>
          <Cpu size={16} aria-hidden="true" /> {name}
        </span>
        <ChevronDown size={16} className={open ? 'rotate' : ''} aria-hidden="true" />
      </button>
      {open && (
        <div className="algorithm-content">
          <div className="algorithm-meta">
            <span>
              Input <b>{input}</b>
            </span>
            <span>
              Current operation <b>{operation}</b>
            </span>
            <span>
              Time <b>{time}</b>
            </span>
            <span>
              Space <b>{space}</b>
            </span>
          </div>
          <div className="algorithm-columns">
            <div>
              <div className="eyebrow">Execution steps</div>
              {steps.map((step, index) => (
                <div className="step" key={step}>
                  <i>{index + 1}</i>
                  {step}
                </div>
              ))}
            </div>
            <div className="code-block">
              <div className="code-label">
                <Code2 size={14} aria-hidden="true" /> Pseudocode
              </div>
              <pre>{code}</pre>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
