import {Showcase} from './FlightShow'
import {createRoot} from 'react-dom/client'
import {FlightDeck} from './FlightDeck'
import './style.css'
createRoot(document.getElementById('app')!).render(new URLSearchParams(location.search).get('demo')==='1'
  ?<Showcase label="亲自驾驶" close={()=>location.search='?route=1'}/>
  :<FlightDeck load={()=>import('./tracker')}/>)
