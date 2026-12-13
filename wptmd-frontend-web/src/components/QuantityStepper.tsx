interface QuantityStepperProps {
  value: number
  min?: number
  max?: number
  label: string
  onChange: (next: number) => void
  compact?: boolean
}

export function QuantityStepper({
  value,
  min = 0,
  max = 20,
  label,
  onChange,
  compact = false,
}: QuantityStepperProps) {
  const isAtMin = value <= min
  const isAtMax = value >= max

  return (
    <div role="group" aria-label={label} className="inline-flex items-center gap-gutter-xs">
      <button
        type="button"
        aria-label={`Kurangi ${label}`}
        disabled={isAtMin}
        onClick={() => !isAtMin && onChange(value - 1)}
        className={`min-w-touch-min min-h-touch-min rounded-md inline-flex items-center justify-center transition-colors duration-120 ${
          isAtMin
            ? 'bg-surface-disabled text-on-surface-disabled cursor-not-allowed'
            : 'bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary cursor-pointer'
        }`}
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          remove
        </span>
      </button>

      <span
        className={`${
          compact ? 'w-8' : 'w-10'
        } text-center font-title text-title-md text-on-surface tabular-nums select-none`}
      >
        {value}
      </span>

      <button
        type="button"
        aria-label={`Tambah ${label}`}
        disabled={isAtMax}
        onClick={() => !isAtMax && onChange(value + 1)}
        className={`min-w-touch-min min-h-touch-min rounded-md inline-flex items-center justify-center transition-colors duration-120 ${
          isAtMax
            ? 'bg-surface-disabled text-on-surface-disabled cursor-not-allowed'
            : 'bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary cursor-pointer'
        }`}
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          add
        </span>
      </button>
    </div>
  )
}
