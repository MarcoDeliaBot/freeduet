import { IconKey, IconTrash } from "@tabler/icons-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  PageEmpty,
  PageRows,
  PageSection,
  PageShell,
} from "@/components/layout/page-shell";
import { NoCardForLogin, NoCardOrphans } from "@/components/passwords/no-card";
import { Button } from "@/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import { useAppLanguage } from "@/freeduet/i18n/provider";
import { deleteSavedLoginMutationOptions } from "@/lib/passwords/mutations";
import { savedLoginsQueryOptions } from "@/lib/passwords/queries";
import { queryClient } from "@/query-client";

export const Route = createFileRoute("/_authed/settings/passwords")({
  component: PasswordsPage,
});

/**
 * The logins you saved from a private sign-in form.
 *
 * The site and username only: a password is write-only, and this page can delete one but never show
 * it. A saved login is used when you confirm it in a sign-in form, or with no card for the one member you
 * switched that on for (D481), and only on https (D474).
 */
function PasswordsPage() {
  const { t, date } = useAppLanguage();
  const logins = useQuery(savedLoginsQueryOptions());
  const remove = useMutation(deleteSavedLoginMutationOptions(queryClient));
  return (
    <PageShell
      title={t("home.passwordsLabel")}
      description={t("passwords.description")}
    >
      <PageSection title={t("passwords.saved")}>
        {logins.data?.passwordManager && logins.data.exampleKey ? (
          <p className="mb-2 text-destructive text-sm">
            {t("passwords.exampleKey")}
          </p>
        ) : null}
        {logins.isPending ? null : logins.error ? (
          <p className="text-destructive text-sm" role="alert">
            {t("passwords.loadError")}
          </p>
        ) : !logins.data.passwordManager ? (
          <PageEmpty>{t("passwords.off")}</PageEmpty>
        ) : logins.data.logins.length === 0 ? (
          <PageEmpty>{t("passwords.empty")}</PageEmpty>
        ) : (
          <PageRows>
            {logins.data.logins.map((login, index) => (
              <div key={login.id}>
                {index > 0 ? <Separator /> : null}
                <Item size="sm">
                  <ItemMedia variant="icon">
                    <IconKey />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>{login.origin}</ItemTitle>
                    <ItemDescription>
                      {login.username}
                      {login.lastUsedAt
                        ? ` · ${t("passwords.lastUsed", { date: date(new Date(login.lastUsedAt)) })}`
                        : ` · ${t("passwords.neverUsed")}`}
                    </ItemDescription>
                    {login.usable === false ? (
                      <ItemDescription className="line-clamp-none">
                        {t("passwords.httpsOnly")}
                      </ItemDescription>
                    ) : (
                      <NoCardForLogin
                        loginId={login.id}
                        origin={login.origin}
                      />
                    )}
                  </ItemContent>
                  <ItemActions>
                    <Button
                      aria-label={t("passwords.deleteAria", {
                        origin: login.origin,
                      })}
                      size="sm"
                      variant="ghost"
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(login.id)}
                    >
                      <IconTrash />
                    </Button>
                  </ItemActions>
                </Item>
              </div>
            ))}
          </PageRows>
        )}
        {logins.data ? (
          <NoCardOrphans
            loginIds={logins.data.logins.map((login) => login.id)}
          />
        ) : null}
        {remove.error ? (
          <p className="mt-2 text-destructive text-sm" role="alert">
            {remove.error.message}
          </p>
        ) : null}
      </PageSection>
    </PageShell>
  );
}
