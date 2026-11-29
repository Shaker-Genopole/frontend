import {
  Activity,
  BookOpen,
  FileCheck2,
  FileLock2,
  FlaskConical,
  Handshake,
  HeartPulse,
  History,
  LayoutDashboard,
  Network,
  Router,
  Scale,
  Settings,
  ShieldHalf,
  Wallet,
} from 'lucide-react'
import { Logo } from '@/assets/logo'
import { LIVE_API } from '@/lib/api'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  user: {
    name: 'Hospital A operator',
    email: 'ops@hospital-a.internal',
    avatar: '',
  },
  teams: [
    { name: 'ZK-SLA Console', logo: Logo, plan: 'Healthcare verification' },
  ],
  navGroups: [
    {
      title: 'Workspace',
      items: [
        { title: 'Overview', url: '/', icon: LayoutDashboard },
        ...(!LIVE_API
          ? [
              { title: 'Deployments', url: '/deployments', icon: Router },
              { title: 'Gateway & telemetry', url: '/gateway', icon: Activity },
              { title: 'Oracle & evidence', url: '/oracle', icon: FileLock2 },
            ]
          : []),
      ],
    },
    {
      title: 'Verification',
      items: [
        { title: 'SLA agreements', url: '/sla-contracts', icon: FileCheck2 },
        { title: 'Proof Lab', url: '/proof-lab', icon: FlaskConical },
        { title: 'Proof ledger', url: '/zk-proofs', icon: ShieldHalf },
        { title: 'Resource negotiation', url: '/negotiation', icon: Handshake },
        ...(!LIVE_API
          ? [
              {
                title: 'Settlements & reviews',
                url: '/settlements',
                icon: Scale,
              },
            ]
          : []),
        {
          title: 'Wallet',
          url: '/wallet',
          icon: Wallet,
        },
      ],
    },
    {
      title: 'Operations',
      items: [
        { title: 'Devices', url: '/devices', icon: HeartPulse },
        { title: 'Infrastructure', url: '/infrastructure', icon: Network },
        ...(!LIVE_API
          ? [{ title: 'Audit trail', url: '/audit-log', icon: History }]
          : []),
      ],
    },
    {
      title: 'Resources',
      items: [
        {
          title: 'Settings',
          icon: Settings,
          items: [
            { title: 'Appearance', url: '/settings/appearance' },
            { title: 'Account', url: '/settings/account' },
          ],
        },
        ...(!LIVE_API
          ? [{ title: 'Help center', url: '/help-center', icon: BookOpen }]
          : []),
      ],
    },
  ],
}
