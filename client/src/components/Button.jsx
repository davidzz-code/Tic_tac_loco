// Text button with the app's variants. Hover styles only apply on devices that
// can hover, so they don't stick after a tap on touch screens.
const VARIANTS = {
  primary: 'bg-gold text-[#1a1a1a] [@media(hover:hover)]:hover:bg-gold-light',
  secondary: 'bg-white/[0.06] text-white border border-white/10 [@media(hover:hover)]:hover:bg-white/10',
  ghost: 'bg-transparent text-gray-300 [@media(hover:hover)]:hover:text-white [@media(hover:hover)]:hover:bg-white/5',
  danger: 'bg-red-500/15 text-red-300 border border-red-500/40 [@media(hover:hover)]:hover:bg-red-500/25',
}

const SIZES = {
  sm: 'min-h-9 px-3 text-sm rounded-lg',
  md: 'min-h-11 px-4 text-[15px] rounded-xl',
  lg: 'h-14 px-5 text-lg rounded-2xl',
}

export default function Button({ variant = 'secondary', size = 'md', className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap transition duration-100 active:scale-[0.97] active:brightness-125 motion-reduce:transform-none disabled:opacity-50 disabled:pointer-events-none ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    />
  )
}
