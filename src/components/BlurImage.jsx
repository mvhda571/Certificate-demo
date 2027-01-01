// Joyi oldindan ajratilgan rasm xiralikdan tiniqlashib chiqadi; keshdagisi darhol ko'rinadi.
const ready = node => { if (node?.complete) node.dataset.ready = '' }

export function BlurImage({ className = '', alt = '', ...props }) {
  const show = event => { event.currentTarget.dataset.ready = '' }
  return <img ref={ready} alt={alt} decoding="async" onLoad={show} onError={show} className={`blur-in ${className}`} {...props}/>
}
