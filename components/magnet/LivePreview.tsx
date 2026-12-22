import LandingRenderer from '../landings/LandingRenderer'
import type { PublicLandingPage } from '../../types/landing'

export default function WebycitasLivePreview({ page }: { page: PublicLandingPage }) {
  return (
    <div className="lg:sticky lg:top-24">
      {/* outer radius = inner 20px + 10px padding */}
      <div className="mx-auto w-full max-w-[390px] rounded-[30px] border border-white/15 bg-black/40 p-2.5">
        {/* transform makes this the containing block for the mock's position:fixed dock,
            so the dock stays inside the frame instead of sticking to the visitor's screen */}
        <div
          className="max-h-[70vh] transform-gpu overflow-y-auto overflow-x-hidden rounded-[20px] bg-white"
          aria-hidden="true"
        >
          <div className="pointer-events-none origin-top">
            <LandingRenderer page={page} />
          </div>
        </div>
      </div>
    </div>
  )
}
