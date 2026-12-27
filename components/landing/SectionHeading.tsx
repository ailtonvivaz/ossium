export default function SectionHeading({ label }: { label: string }) {
  return (
    <div className="flex flex-row items-center gap-2 px-6 mb-3">
      <div className="flex flex-row items-center">
        <div className="h-px w-20 bg-gradient-to-l from-[#3a3a3a] to-transparent sm:w-40"></div>
        <div className="h-1.5 w-1.5 rounded-full border border-[#3a3a3a] bg-transparent"></div>
      </div>
      <div
        className="bg-[#0e0f10] relative flex h-7 flex-row items-center gap-2 rounded-md border border-[#3a3a3a] px-4 text-sm tracking-wider whitespace-nowrap text-[#e5e5e5]"
        style={{ fontFamily: 'var(--font-inter), "Inter Fallback", system-ui, sans-serif' }}
      >
        <span>{label}</span>
      </div>
      <div className="flex flex-row items-center">
        <div className="h-1.5 w-1.5 rounded-full border border-[#3a3a3a] bg-transparent"></div>
        <div className="h-px w-20 bg-gradient-to-r from-[#3a3a3a] to-transparent sm:w-40"></div>
      </div>
    </div>
  );
}