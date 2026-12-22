interface FilterBarProps {
  ariaLabel: string;
  options: readonly string[];
  selected: string;
  onSelect: (option: string) => void;
}

export function FilterBar({ ariaLabel, options, selected, onSelect }: FilterBarProps) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={ariaLabel}>
      {options.map((option) => {
        const active = selected === option;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(option)}
            className={`px-3.5 py-2 rounded-full text-xs tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
              active
                ? 'bg-[#566B50] text-white border-[#566B50] font-medium'
                : 'bg-white text-[#4A423A] border-[#C9AF7A]/55 hover:border-[#566B50]/70 hover:text-[#1F4020]'
            }`}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
