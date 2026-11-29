import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowDown, ArrowRight, Check, Minus } from 'lucide-react'
import { Logo } from '@/assets/logo'
import { cn } from '@/lib/utils'
import { DemoPlayer } from './demo-player'
import './landing.css'
import { SignalStrip } from './signal-strip'
import { useCases } from './use-cases'

const VISIBILITY: [string, boolean, boolean, boolean][] = [
  ['Patient identity, ward and bed', true, false, false],
  ['Gateway signing key', true, false, false],
  ['Receipts, device aliases and timings', true, true, false],
  ['Evidence root and agreed policy', true, true, true],
  ['Proof and verdict', true, true, true],
  ['Escrow, reward and penalty', true, true, true],
]

export function Landing() {
  const [current, setCurrent] = useState('')
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent(e.target.id)
      },
      { rootMargin: '-35% 0px -60% 0px' }
    )
    document
      .querySelectorAll('.lp-case, .lp-vis')
      .forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    document
      .querySelector(`.lp-index a[href="#${current}"]`)
      ?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [current])

  return (
    <div className='lp'>
      <header className='lp-top'>
        <Link to='/landing' className='lp-brand'>
          <Logo className='size-8' />
          <span>ZK-SLA</span>
        </Link>
        <nav aria-label='Site'>
          <a href='#use-cases'>Use cases</a>
          <a href='#visibility'>Who sees what</a>
          <Link to='/sign-in' className='lp-btn lp-btn-dark'>
            Sign in
          </Link>
        </nav>
      </header>

      <section className='lp-hero'>
        <h1>Prove the care was delivered. Keep the signal private.</h1>
        <div className='lp-hero-side'>
          <p>
            Hospitals measure the service, providers prove they met the
            agreement, and Sui settles the payment. Nobody else sees a reading,
            a device or a ward.
          </p>
          <div className='lp-cta'>
            <a href='#use-cases' className='lp-btn lp-btn-dark'>
              Watch it work <ArrowDown />
            </a>
            <Link to='/sign-in' className='lp-btn'>
              Open the console
            </Link>
          </div>
        </div>
      </section>
      <SignalStrip />

      <section className='lp-terms' aria-label='What one agreement checks'>
        <h2>What one agreement checks, every period</h2>
        <dl>
          <div>
            <dt>ECG sample latency</dt>
            <dd>
              ≤ 2 <small>s</small>
            </dd>
          </div>
          <div>
            <dt>Expected samples received</dt>
            <dd>
              ≥ 99 <small>%</small>
            </dd>
          </div>
          <div>
            <dt>Between glucose updates</dt>
            <dd>
              ≤ 5 <small>min</small>
            </dd>
          </div>
        </dl>
      </section>

      <div id='use-cases' className='lp-index'>
        <nav aria-label='Use cases'>
          {useCases.map((u) => (
            <a
              key={u.id}
              href={`#${u.id}`}
              className={cn(current === u.id && 'is-on')}
              aria-current={current === u.id ? 'true' : undefined}
            >
              {u.name}
            </a>
          ))}
        </nav>
      </div>

      {useCases.map((u) => (
        <section key={u.id} id={u.id} className='lp-case'>
          <div className='lp-case-head'>
            <h2>{u.title}</h2>
            <p>{u.summary}</p>
          </div>
          <DemoPlayer useCase={u} />
        </section>
      ))}

      <section id='visibility' className='lp-vis'>
        <div className='lp-case-head'>
          <h2>Who sees what</h2>
          <p>
            Trust is split by design. The hospital owns the measurement, the
            provider owns the proof, and everyone else checks commitments.
          </p>
        </div>
        <div className='lp-table'>
          <table>
            <thead>
              <tr>
                <th scope='col'>
                  <span className='sr-only'>Information</span>
                </th>
                <th scope='col'>Hospital A</th>
                <th scope='col'>Provider</th>
                <th scope='col'>Auditor and Sui</th>
              </tr>
            </thead>
            <tbody>
              {VISIBILITY.map(([label, ...seen]) => (
                <tr key={label}>
                  <th scope='row'>{label}</th>
                  {seen.map((yes, i) => (
                    <td key={i} className={cn(yes && 'is-on')}>
                      {yes ? <Check /> : <Minus />}
                      <span className='sr-only'>{yes ? 'Yes' : 'No'}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className='lp-measured'>
          <div>
            <dt>Median proving time</dt>
            <dd>662 ms</dd>
          </div>
          <div>
            <dt>Median verification</dt>
            <dd>9 ms</dd>
          </div>
          <div>
            <dt>Proof size</dt>
            <dd>192 B</dd>
          </div>
          <p>
            Measured on the sla_compliance circuit, Groth16 over BLS12-381,
            single machine, off-chain verification.
          </p>
        </dl>
      </section>

      <footer className='lp-foot'>
        <div>
          <h2>Run an agreement yourself</h2>
          <Link to='/sign-in' className='lp-btn lp-btn-light'>
            Open the console <ArrowRight />
          </Link>
        </div>
        <p>
          <Logo className='size-6' /> Smart Intelligent System, COSMO Team,
          ISIBC Laboratory
        </p>
      </footer>
    </div>
  )
}
