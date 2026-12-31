import React from 'react'
import { Blocks, CircleHelp, LogIn, LogOut, Plug, Settings, UserCog } from 'lucide-react'
import { appStoreActions } from '@/store/actions'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { useOptionalShortcutLabel } from '@/lib/keyboard/useShortcutLabel'
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import type {
  HelpMenuController,
  SetupMilestones
} from '@/components/sidebar/chrome/help-menu-controller'
import { HelpMenuItems } from '@/components/sidebar/chrome/HelpMenuItems'
import { refocusTriggerIfFocusLost } from './app-rail-menu-focus'
import type { AppRailAccount } from './AppRailAccountMenu'

const ACCOUNT_ACTION_ROW_CLASS = 'min-h-8'

export type AppRailAccountMenuContentProps = {
  account: AppRailAccount | null
  help: HelpMenuController
  milestones: SetupMilestones | null
  settingsActive: boolean
  settingsLabel: string
  onOpenSettings: () => void
  onRequestSignOut: () => void
  triggerRef: React.RefObject<HTMLButtonElement | null>
  viewAtOpenRef: React.RefObject<string | null>
}

export function AppRailAccountMenuContent({
  account,
  help,
  settingsActive,
  settingsLabel,
  onOpenSettings,
  onRequestSignOut,
  triggerRef,
  viewAtOpenRef
}: AppRailAccountMenuContentProps): React.JSX.Element {
  const t = useTranslate()
  const settingsShortcut = useOptionalShortcutLabel('app.settings')

  const openSettingsTarget = (pane: 'accounts' | 'plugins' | 'mcp-servers'): void => {
    appStoreActions.openSettingsTarget({ pane, repoId: null })
    onOpenSettings()
  }

  return (
    <DropdownMenuContent
      side="right"
      align="end"
      sideOffset={8}
      className="w-52"
      onCloseAutoFocus={(event) => {
        if (
          useAppStore.getState().activeView === 'settings' &&
          viewAtOpenRef.current !== 'settings'
        ) {
          event.preventDefault()
        }
        refocusTriggerIfFocusLost(triggerRef.current)
      }}
    >
      {account ? (
        <>
          <DropdownMenuLabel className="flex flex-col gap-0.5 py-1.5">
            <span className="truncate text-xs font-medium text-foreground">{account.name}</span>
            {account.email ? (
              <span className="truncate text-[11px] font-normal text-muted-foreground">
                {account.email}
              </span>
            ) : null}
          </DropdownMenuLabel>
          <DropdownMenuItem className={ACCOUNT_ACTION_ROW_CLASS} onSelect={onRequestSignOut}>
            <LogOut className="size-3.5" />
            {t('auto.components.settings.orcaAccount.signOut', 'Sign out')}
          </DropdownMenuItem>
        </>
      ) : (
        <DropdownMenuItem
          className={ACCOUNT_ACTION_ROW_CLASS}
          onSelect={() => void appStoreActions.connectCurrentOrcaProfile()}
        >
          <LogIn className="size-3.5" />
          {t('auto.components.settings.orcaAccount.signIn', 'Sign in to SevMind')}
        </DropdownMenuItem>
      )}
      <DropdownMenuSeparator />
      <DropdownMenuItem
        className={ACCOUNT_ACTION_ROW_CLASS}
        onSelect={() => openSettingsTarget('accounts')}
      >
        <UserCog className="size-3.5" />
        {t('auto.hooks.useSettingsNavigationMetadata.f70ac54d38', 'AI Provider Accounts')}
      </DropdownMenuItem>
      <DropdownMenuItem
        className={ACCOUNT_ACTION_ROW_CLASS}
        onSelect={onOpenSettings}
        aria-current={settingsActive ? 'page' : undefined}
      >
        <Settings className="size-3.5" />
        {settingsLabel}
        {settingsShortcut ? <DropdownMenuShortcut>{settingsShortcut}</DropdownMenuShortcut> : null}
      </DropdownMenuItem>
      <DropdownMenuItem
        className={ACCOUNT_ACTION_ROW_CLASS}
        onSelect={() => openSettingsTarget('plugins')}
      >
        <Blocks className="size-3.5" />
        {t('auto.components.settings.PluginsSettingsSection.title', 'Plugins')}
      </DropdownMenuItem>
      <DropdownMenuItem
        className={ACCOUNT_ACTION_ROW_CLASS}
        onSelect={() => openSettingsTarget('mcp-servers')}
      >
        <Plug className="size-3.5" />
        {t('settings.pages.skillsMcp', 'Skills & MCP')}
      </DropdownMenuItem>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger className={ACCOUNT_ACTION_ROW_CLASS}>
          <CircleHelp className="size-3.5" />
          {t('auto.components.sidebar.SidebarSettingsHelpMenu.2991a0106c', 'Help')}
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent scrollable className="min-w-44 whitespace-nowrap">
          <HelpMenuItems {...help.itemProps} />
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    </DropdownMenuContent>
  )
}
