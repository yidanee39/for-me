import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { APP_NAME } from './config'
import { Box } from './pages/Box'
import { Home } from './pages/Home'
import { Read } from './pages/Read'
import { Write } from './pages/Write'
import './styles.css'

/* 주소: #write 쓰기, #box 편지함, #l-<비밀 값> 내 편지, #s-<공개 값> 공유된 편지.
   # 뒤는 서버로 전송되지 않아 편지의 비밀 값이 접속 기록에 남지 않습니다. */
function App() {
  const [route, setRoute] = useState(location.hash.slice(1))
  useEffect(() => {
    const go = () => { setRoute(location.hash.slice(1)); window.scrollTo(0, 0) }
    addEventListener('hashchange', go)
    return () => removeEventListener('hashchange', go)
  }, [])

  const page = () => {
    if (route === 'write') return <Write />
    if (route === 'box') return <Box />
    if (route.startsWith('l-')) return <Read key={route} id={route.slice(2)} shared={false} />
    if (route.startsWith('s-')) return <Read key={route} id={route.slice(2)} shared />
    return <Home />
  }
  return (
    <>
      <header className="top"><div className="wrap row"><a className="brand" href="#home">{APP_NAME}</a><nav><a href="#write">편지 쓰기</a><a href="#box">편지함</a></nav></div></header>
      {page()}
    </>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
