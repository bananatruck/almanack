"use client";

import { useTransition } from "react";
import Button from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { setFollowing } from "@/lib/actions";

export default function FollowButton({ userId, following }: { userId: string; following: boolean }) {
  const { toast } = useToast();
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant={following ? "secondary" : "primary"}
      loading={pending}
      onClick={() =>
        start(async () => {
          const result = await setFollowing(userId, !following);
          if (!result.ok) toast(result.error, "error");
        })
      }
    >
      {following ? "Unfollow" : "Follow"}
    </Button>
  );
}
