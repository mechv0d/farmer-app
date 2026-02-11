type PanelIconProps = {
    src: string
    alt: string
    draggable?: boolean // Using ? makes it optional
  }
  
  export const PanelIcon = ({ src, alt, draggable = false }: PanelIconProps) => {
    // We append 'not-draggable' only if draggable is falsy
    const dragClass = !draggable ? 'not-draggable' : '';
  
    return (
      <img 
        className={`info-pill__icon pixel-icon pixel-icon--panel ${dragClass}`.trim()} 
        src={src} 
        alt={alt} 
        draggable={draggable}
      />
    )
  }