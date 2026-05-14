/**
 * Google Material Symbols Outlined wrapper.
 * Pass `fill` for icons that use filled style in the design (e.g. folder, warning).
 */
export default function Icon({ name, className = '', fill = false, style, ...props }) {
  return (
    <span
      className={`material-symbols-outlined ${className}`.trim()}
      data-fill={fill ? '1' : undefined}
      style={style}
      {...props}
    >
      {name}
    </span>
  )
}
