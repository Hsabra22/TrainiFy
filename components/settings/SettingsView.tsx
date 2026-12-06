"use client";

import { useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, KeyRound, LogOut, ShieldAlert, Trash2, UserRound, Dumbbell, Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { FormField } from "@/components/shared/FormField";
import { PageHeader } from "@/components/shared/PageHeader";
import { ErrorState, PageSkeleton } from "@/components/shared/States";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { FitnessProfileForm } from "@/components/customer/FitnessProfileForm";
import { useUser } from "@/hooks/queries/auth/useUser";
import { useGetProfile } from "@/hooks/queries/profile/useGetProfile";
import { useGetMyFitnessProfile } from "@/hooks/queries/customer/useGetCustomers";
import { useUpdateProfile } from "@/hooks/mutations/profile/useUpdateProfile";
import { useUploadAvatar } from "@/hooks/mutations/profile/useUploadAvatar";
import { useRemoveAvatar } from "@/hooks/mutations/profile/useRemoveAvatar";
import { useUpdatePassword } from "@/hooks/mutations/auth/useUpdatePassword";
import { useSignOutEverywhere } from "@/hooks/mutations/auth/useSignOutEverywhere";
import { useDeleteAccount } from "@/hooks/mutations/auth/useDeleteAccount";
import { useTheme } from "@/providers/ThemeProvider";
import { AVATAR_TYPES, profileUpdateSchema, type Profile, type ProfileUpdateInput } from "@/types/profile.types";
import { changePasswordSchema, type ChangePasswordInput } from "@/types/auth.types";

function Section({ id, icon: Icon, title, description, children }: { id?: string; icon: typeof UserRound; title: string; description: string; children: React.ReactNode }) {
  return (
    <section id={id} className="surface scroll-mt-24 grid gap-6 p-6 lg:grid-cols-[16rem_1fr]">
      <div>
        <p className="flex items-center gap-2 font-semibold">
          <Icon className="text-primary size-4" /> {title}
        </p>
        <p className="text-muted-foreground mt-1 text-sm">{description}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

function ProfileForm({ profile }: { profile: Profile }) {
  const update = useUpdateProfile();
  const upload = useUploadAvatar();
  const remove = useRemoveAvatar();
  const fileRef = useRef<HTMLInputElement>(null);
  const form = useForm<ProfileUpdateInput>({
    resolver: zodResolver(profileUpdateSchema),
    values: { full_name: profile.full_name ?? "", username: profile.username ?? "", phone: profile.phone ?? "" },
  });
  const { errors, isDirty } = form.formState;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <UserAvatar name={profile.full_name} path={profile.avatar_path} className="size-20" />
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileRef}
            type="file"
            accept={AVATAR_TYPES.join(",")}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload.mutate({ userId: profile.user_id, file });
              e.target.value = "";
            }}
          />
          <Button variant="outline" size="sm" loading={upload.isPending} onClick={() => fileRef.current?.click()}>
            <Camera /> Change photo
          </Button>
          {profile.avatar_path && (
            <Button variant="ghost" size="sm" loading={remove.isPending} onClick={() => remove.mutate(profile.user_id)}>
              Remove
            </Button>
          )}
          <p className="text-muted-foreground w-full text-xs">JPG, PNG or WebP, up to 5 MB.</p>
        </div>
      </div>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={form.handleSubmit((input) => update.mutate({ userId: profile.user_id, input }))}>
        <FormField id="full_name" label="Full name" error={errors.full_name?.message}>
          <Input id="full_name" {...form.register("full_name")} />
        </FormField>
        <FormField id="username" label="Username" error={errors.username?.message}>
          <Input id="username" {...form.register("username")} />
        </FormField>
        <FormField id="email" label="Email" hint="Contact support to change your email.">
          <Input id="email" value={profile.email ?? ""} disabled readOnly />
        </FormField>
        <FormField id="phone" label="Phone" error={errors.phone?.message}>
          <Input id="phone" type="tel" {...form.register("phone")} />
        </FormField>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={!isDirty} loading={update.isPending}>
            Save profile
          </Button>
        </div>
      </form>
    </div>
  );
}

function PasswordForm() {
  const update = useUpdatePassword();
  const form = useForm<ChangePasswordInput>({ resolver: zodResolver(changePasswordSchema), defaultValues: { password: "", confirmPassword: "" } });
  const { errors } = form.formState;
  return (
    <form className="grid gap-4 sm:grid-cols-2" onSubmit={form.handleSubmit(({ password }) => update.mutate(password, { onSuccess: () => form.reset() }))}>
      <FormField id="new-password" label="New password" error={errors.password?.message}>
        <Input id="new-password" type="password" autoComplete="new-password" {...form.register("password")} />
      </FormField>
      <FormField id="confirm-new-password" label="Confirm new password" error={errors.confirmPassword?.message}>
        <Input id="confirm-new-password" type="password" autoComplete="new-password" {...form.register("confirmPassword")} />
      </FormField>
      <div className="sm:col-span-2">
        <Button type="submit" loading={update.isPending}>
          Update password
        </Button>
      </div>
    </form>
  );
}

/** Account settings for every role (fitness profile for customers). */
export function SettingsView() {
  const { data: me } = useUser();
  const profile = useGetProfile();
  const fitness = useGetMyFitnessProfile();
  const { theme, setTheme } = useTheme();
  const signOutEverywhere = useSignOutEverywhere();
  const deleteAccount = useDeleteAccount();

  if (!me || profile.isLoading) return <PageSkeleton />;
  if (profile.isError || !profile.data) return <ErrorState error={profile.error} onRetry={() => profile.refetch()} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Manage your profile, security and preferences." />
      <Section icon={UserRound} title="Profile" description="How you appear to trainers, clients and the TrainiFy team.">
        <ProfileForm profile={profile.data} />
      </Section>
      {me.role === "customer" && (
        <Section id="fitness" icon={Dumbbell} title="Fitness profile" description="Used to generate and personalise your programs. Health details stay private.">
          {fitness.isLoading ? null : <FitnessProfileForm userId={me.id} profile={fitness.data ?? null} />}
        </Section>
      )}
      <Section icon={Palette} title="Appearance" description="Choose light or dark mode.">
        <label className="flex items-center gap-3 text-sm font-medium">
          <Switch checked={theme === "dark"} onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")} /> Dark mode
        </label>
      </Section>
      <Section icon={KeyRound} title="Password" description="At least 10 characters with upper and lower case letters and a number.">
        <PasswordForm />
      </Section>
      <Section icon={ShieldAlert} title="Security" description="Sign out of TrainiFy on every device, e.g. if you lost a phone.">
        <ConfirmDialog
          title="Sign out everywhere?"
          description="All your sessions, including this one, end immediately."
          confirmLabel="Sign out everywhere"
          onConfirm={() => signOutEverywhere.mutateAsync()}
          trigger={
            <Button variant="outline">
              <LogOut /> Sign out of all devices
            </Button>
          }
        />
      </Section>
      {me.role !== "admin" && (
        <Section icon={Trash2} title="Close account" description="Your personal data is anonymised. Order and program records are kept anonymously for our records.">
          <ConfirmDialog
            title="Close your account?"
            description="You'll be signed out and won't be able to sign in again. This can't be undone."
            confirmLabel="Close my account"
            destructive
            confirmWord="DELETE"
            onConfirm={() => deleteAccount.mutateAsync()}
            trigger={
              <Button variant="outline" className="text-destructive">
                <Trash2 /> Close my account
              </Button>
            }
          />
        </Section>
      )}
    </div>
  );
}
