import { useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/config/demo'
import { Loader2, LogIn } from 'lucide-react'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
import { LIVE_API, login } from '@/lib/api'
import { sleep, cn } from '@/lib/utils'
import { toAuthUser } from '@/hooks/use-session'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/password-input'
import { useDemoStore } from '@/features/demo/store'
import { WORKSPACES, workspaceFor } from '@/features/demo/workspaces'

const formSchema = z.object({
  email: z.email({
    error: (iss) => (iss.input === '' ? 'Please enter your email.' : undefined),
  }),
  password: z
    .string()
    .min(1, 'Please enter your password.')
    .min(7, 'Password must be at least 7 characters long.'),
})

interface UserAuthFormProps extends React.HTMLAttributes<HTMLFormElement> {
  redirectTo?: string
}

export function UserAuthForm({
  className,
  redirectTo,
  ...props
}: UserAuthFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()
  const { auth } = useAuthStore()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  function onSubmit(data: z.infer<typeof formSchema>) {
    setIsLoading(true)

    if (LIVE_API) {
      toast.promise(login(data.email, data.password), {
        loading: 'Signing in...',
        success: ({ token, account }) => {
          setIsLoading(false)
          auth.setUser(toAuthUser(account))
          auth.setAccessToken(token)
          navigate({ to: redirectTo || '/', replace: true })
          return `Welcome back, ${account.organisation}!`
        },
        error: () => {
          setIsLoading(false)
          return 'Invalid email or password'
        },
      })
      return
    }

    toast.promise(sleep(2000), {
      loading: 'Signing in...',
      success: () => {
        setIsLoading(false)

        // Offline session with expiry computed at success time
        const role = workspaceFor(data.email)
        useDemoStore.getState().dispatch({ type: 'role', role })
        const mockUser = {
          accountNo: 'ACC001',
          email: data.email,
          role: [role],
          organisation: WORKSPACES[role].name,
          exp: Date.now() + 24 * 60 * 60 * 1000, // 24 hours from now
        }

        // Set user and access token
        auth.setUser(mockUser)
        auth.setAccessToken('mock-access-token')

        // Redirect to the stored location or default to dashboard
        const targetPath = redirectTo || '/'
        navigate({ to: targetPath, replace: true })

        return `Welcome back, ${data.email}!`
      },
      error: 'Error',
    })
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn('grid gap-3', className)}
        {...props}
      >
        <FormField
          control={form.control}
          name='email'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input placeholder='name@example.com' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='password'
          render={({ field }) => (
            <FormItem className='relative'>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <PasswordInput placeholder='********' {...field} />
              </FormControl>
              <FormMessage />
              <Link
                to='/forgot-password'
                className='absolute inset-e-0 -top-0.5 text-sm font-medium text-muted-foreground hover:opacity-75'
              >
                Forgot password?
              </Link>
            </FormItem>
          )}
        />
        <Button className='mt-2' disabled={isLoading}>
          {isLoading ? <Loader2 className='animate-spin' /> : <LogIn />}
          Sign in
        </Button>
        {!LIVE_API && (
          <div className='grid gap-2 border-t pt-4'>
            <p className='text-xs text-muted-foreground'>
              Choose an organisation
            </p>
            {Object.values(WORKSPACES).map((w) => (
              <Button
                key={w.email}
                type='button'
                variant='outline'
                className='justify-start'
                disabled={isLoading}
                onClick={() => {
                  form.setValue('email', w.email, { shouldValidate: true })
                  form.setValue('password', DEMO_PASSWORD, {
                    shouldValidate: true,
                  })
                }}
              >
                {w.name}
                <span className='ms-auto text-xs font-normal text-muted-foreground'>
                  {w.label}
                </span>
              </Button>
            ))}
          </div>
        )}
        {LIVE_API && (
          <div className='rounded-md border border-dashed p-3 text-sm'>
            <p className='font-medium'>Demo operators</p>
            <p className='text-muted-foreground'>
              {DEMO_ACCOUNTS.map((a) => a.email).join(' or ')}, password{' '}
              <span className='font-mono'>{DEMO_PASSWORD}</span>
            </p>
            <div className='mt-2 grid grid-cols-2 gap-2'>
              {DEMO_ACCOUNTS.map((a) => (
                <Button
                  key={a.email}
                  type='button'
                  variant='outline'
                  size='sm'
                  disabled={isLoading}
                  onClick={() => {
                    form.setValue('email', a.email, { shouldValidate: true })
                    form.setValue('password', DEMO_PASSWORD, {
                      shouldValidate: true,
                    })
                  }}
                >
                  {a.label} demo
                </Button>
              ))}
            </div>
          </div>
        )}
      </form>
    </Form>
  )
}
