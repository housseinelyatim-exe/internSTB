import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Gender } from "@/api/types";
import malePlaceholder from "@/assets/avatar-placeholder-male.svg";
import femalePlaceholder from "@/assets/avatar-placeholder-female.svg";

interface UserAvatarProps {
  pictureUrl?: string | null;
  gender?: Gender | null;
  size?: "default" | "sm" | "lg";
  className?: string;
}

export function UserAvatar({ pictureUrl, gender, size = "default", className }: UserAvatarProps) {
  const placeholder = gender === Gender.Female ? femalePlaceholder : malePlaceholder;

  return (
    <Avatar size={size} className={className}>
      <AvatarImage src={pictureUrl ?? placeholder} alt="Photo de profil" />
      <AvatarFallback>
        <img src={placeholder} alt="Avatar par défaut" className="size-full rounded-full" />
      </AvatarFallback>
    </Avatar>
  );
}
