import { RouterProvider } from 'react-router'
import { router } from '@/routes/router'
import { SettingsProvider } from '@/app/SettingsProvider'
import { ToastProvider } from '@/components/ui/Toast'

export const App = () => (
  <ToastProvider>
    <SettingsProvider>
      <RouterProvider router={router} />
    </SettingsProvider>
  </ToastProvider>
)
