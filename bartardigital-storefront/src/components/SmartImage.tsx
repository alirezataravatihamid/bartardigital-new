"use client";

import { useState } from "react";
import { resolveMediaUrl } from "@/lib/media-url";
import { Icon } from "./Icon";

export function SmartImage({
  src,
  alt,
  className = "",
  eager = false,
  thumbnail = false,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  eager?: boolean;
  thumbnail?: boolean;
}) {
  const resolved = resolveMediaUrl(src, thumbnail);
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const failed = Boolean(resolved) && failedSource === resolved;
  const available = Boolean(resolved && !failed);
  return (
    <span
      className={`smartImage ${available ? "hasImage" : "isFailed"} ${className}`}
      aria-label={!available ? alt : undefined}
    >
      {available ? (
        <img
          src={resolved!}
          alt={alt}
          width={640}
          height={640}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          fetchPriority={eager ? "high" : "auto"}
          onError={() => setFailedSource(resolved!)}
        />
      ) : (
        <span className="storeImageUnavailable">
          <Icon name="image" />
          <small>تصویر موجود نیست</small>
        </span>
      )}
    </span>
  );
}
