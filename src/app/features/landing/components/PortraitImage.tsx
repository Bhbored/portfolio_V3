import { useLanding } from "../../../providers/LandingProvider"
import MediaImage from "../../../shared/components/MediaImage"

export default function PortraitImage() {
  const { personalInfo } = useLanding()

  return (
    <MediaImage
      src={personalInfo.profile_image}
      alt={`${personalInfo.name || "Developer"} portrait`}
      frame="none"
      loading="eager"
      fetchPriority="high"
      className="size-full bg-surface-container-high"
      imageClassName="object-cover object-[center_15%] md:object-[center_20%] portrait-mask brightness-100 transition-all duration-700 group-hover:brightness-105 group-hover:scale-105"
      fallback={
        <div
          className="absolute inset-0 flex size-full items-center justify-center bg-surface-container-high text-on-surface-variant"
          aria-label="No profile image"
        />
      }
    />
  )
}
