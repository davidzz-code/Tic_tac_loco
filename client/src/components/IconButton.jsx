// Round icon-only button with a 44×44 touch target (children: a 24px icon).
export default function IconButton({ label, className = '', children, type = 'button', ...props }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-300 transition-colors [@media(hover:hover)]:hover:text-white [@media(hover:hover)]:hover:bg-white/10 ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
