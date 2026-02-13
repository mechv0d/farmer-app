type PanelIconProps = {
    src: string
    alt: string
    size?: number
  }
  
  export const PanelIcon = ({ src, alt, size = 20 }: PanelIconProps) => {

  if (!src) return null

  return (
    <img 
      className={`info-pill__icon pixel-icon pixel-icon--panel`.trim()} 
      src={src} 
      alt={alt} 
      style={{ width: size, height: size }}
    />
  )
}