/*
 *  ███████╗████████╗██╗   ██╗██████╗ ██╗ ██████╗
 *  ██╔════╝╚══██╔══╝██║   ██║██╔══██╗██║██╔═══██╗
 *  ███████╗   ██║   ██║   ██║██║  ██║██║██║   ██║
 *  ╚════██║   ██║   ██║   ██║██║  ██║██║██║   ██║
 *  ███████║   ██║   ╚██████╔╝██████╔╝██║╚██████╔╝
 *  ╚══════╝   ╚═╝    ╚═════╝ ╚═════╝ ╚═╝ ╚═════╝
 *
 */

import './tracing'
import './console-capture'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { WagmiProvider } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/space-grotesk'
import { config } from './config'
import App from './App'
import { installShareSync } from './lib/share'
import './index.css'

const queryClient = new QueryClient()

installShareSync()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <App />
        <Toaster
          position="top-center"
          theme="dark"
          toastOptions={{
            style: {
              background: 'linear-gradient(150deg, #1b2c52, #101b36)',
              color: '#f5f8ff',
              border: '1px solid rgba(160,195,255,0.12)',
              borderRadius: '16px',
              boxShadow: '8px 8px 22px rgba(1,4,14,0.7), -4px -4px 12px rgba(130,170,255,0.07)',
            },
          }}
        />
      </QueryClientProvider>
    </WagmiProvider>
  </StrictMode>,
)

