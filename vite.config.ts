import { defineConfig, loadEnv } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { gullChatApi, mentorApi } from './coach/api'

export default defineConfig(({mode})=>{
  const env=loadEnv(mode, process.cwd(),'AEROLAB_')
  const api=mentorApi({url:env.AEROLAB_CHAT_URL,key:env.AEROLAB_KEY,model:env.AEROLAB_MODEL})
  const gull=gullChatApi({url:env.AEROLAB_CHAT_URL,key:env.AEROLAB_KEY,model:env.AEROLAB_MODEL})
  return {
    base:'./',
    plugins:[viteSingleFile(),{
      name:'local-flight-mentor',
      configureServer(server){
        server.middlewares.use('/api/mentor',api)
        server.middlewares.use('/api/gull/chat',gull)
      },
      configurePreviewServer(server){
        server.middlewares.use('/api/mentor',api)
        server.middlewares.use('/api/gull/chat',gull)
      }
    }],
    server:{host:'127.0.0.1',port:5173,strictPort:true},
    build:{target:'es2022'}
  }
})
