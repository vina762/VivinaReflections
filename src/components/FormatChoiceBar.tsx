import { BookOpen, Headphones, Video } from 'lucide-react';
import { useReader } from '../context/ReaderContext';

export type FormatFilter = 'all' | 'read' | 'listen' | 'watch';

interface FormatChoiceBarProps {
  selected: FormatFilter;
  onSelect: (next: FormatFilter) => void;
  showDescriptions?: boolean;
}

export function FormatChoiceBar({ selected, onSelect, showDescriptions = false }: FormatChoiceBarProps) {
  const { copy } = useReader();

  const options: {
    id: FormatFilter;
    label: string;
    desc: string;
    icon: typeof BookOpen;
  }[] = [
    { id: 'read', label: copy.formats.read, desc: copy.formats.readDesc, icon: BookOpen },
    { id: 'listen', label: copy.formats.listen, desc: copy.formats.listenDesc, icon: Headphones },
    { id: 'watch', label: copy.formats.watch, desc: copy.formats.watchDesc, icon: Video },
  ];

  if (showDescriptions) {
    return (
      <div className="grid sm:grid-cols-3 gap-4" role="group" aria-label="Choose a reflection format">
        {options.map((opt) => {
          const Icon = opt.icon;
          const active = selected === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelect(opt.id)}
              aria-pressed={active}
              className={`text-left rounded-2xl p-6 border transition-all cursor-pointer flex flex-col gap-2 ${
                active
                  ? 'bg-[#1F4020] text-white border-[#1F4020]'
                  : 'bg-[#FAF6EE] hover:bg-white text-[#2B2621] border-[#C9AF7A]/70'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon
                  className={`w-5 h-5 ${active ? 'text-[#DDB155]' : 'text-[#566B50]'}`}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className={`font-serif text-2xl ${active ? 'text-white' : 'text-[#1F4020]'}`}>
                  {opt.label}
                </span>
              </div>
              <p className={`text-sm leading-relaxed ${active ? 'text-[#EAE5D8]' : 'text-[#4A423A]'}`}>
                {opt.desc}
              </p>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Filter by format"
      className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-[#F3EDE0] border border-[#C9AF7A]/55"
    >
      <button
        type="button"
        onClick={() => onSelect('all')}
        aria-pressed={selected === 'all'}
        className={`h-8 px-3.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
          selected === 'all' ? 'bg-[#1F4020] text-white' : 'text-[#2B2621] hover:bg-white/70'
        }`}
      >
        {copy.formats.all}
      </button>
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = selected === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onSelect(opt.id)}
            aria-pressed={active}
            className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              active ? 'bg-[#1F4020] text-white' : 'text-[#2B2621] hover:bg-white/70'
            }`}
          >
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
