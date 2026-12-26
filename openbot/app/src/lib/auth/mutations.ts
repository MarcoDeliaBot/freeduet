import { mutationOptions, type QueryClient } from "@tanstack/react-query";
import { forgetAllWords } from "@/freeduet/preview/kept-words";
import { client } from "@/lib/client";
import { authKeys } from "./queries";

async function signOut() {
  await client("/api/auth/sign-out", {
    method: "POST",
    fallback: "Could not sign out",
  });
}

export function signOutMutationOptions(queryClient: QueryClient) {
  return mutationOptions({
    mutationFn: signOut,
    onSuccess: () => {
      // FreeDuet (D418): words kept from a preview page do not stay for the next person in this tab.
      forgetAllWords();
      queryClient.removeQueries({ queryKey: authKeys.all });
    },
  });
}
