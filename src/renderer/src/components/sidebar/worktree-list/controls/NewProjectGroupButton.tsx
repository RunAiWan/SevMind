import React, { useState } from 'react'
import { Layers } from 'lucide-react'
import { toast } from 'sonner'
import { lazyWithRetry } from '@/app-shell/startup/lazy-with-retry'
import { useLatchedOpen } from '@/hooks/use-latched-open'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { keepPaneFocusPressProps } from '@/lib/overlay-interaction/focus-keeping-press'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../../../shared/execution-host/execution-host'
import { appStoreActions } from '@/store/actions'

const LazyProjectGroupNameDialog = lazyWithRetry(
  () =>
    import('../rows/ProjectGroupNameDialog').then((module) => ({
      default: module.ProjectGroupNameDialog
    })),
  { reloadKey: 'new-project-group-name-dialog' }
)

/** Sidebar header button: create an empty project group that projects and their worktrees can join. */
export function NewProjectGroupButton(): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const hasOpened = useLatchedOpen(open)
  const label = t('auto.components.sidebar.NewProjectGroupButton.label', '新建项目组')
  const handleSubmit = async (name: string): Promise<void> => {
    const group = await appStoreActions.createProjectGroup(name, LOCAL_EXECUTION_HOST_ID)
    if (!group) {
      toast.error(t('auto.components.sidebar.NewProjectGroupButton.failed', '创建项目组失败'))
      throw new Error('failed to create project group')
    }
  }
  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost-muted"
            size="icon-xs"
            aria-label={label}
            {...keepPaneFocusPressProps}
            onClick={() => setOpen(true)}
          >
            <Layers className="size-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6}>
          {label}
        </TooltipContent>
      </Tooltip>
      {hasOpened ? (
        <React.Suspense fallback={null}>
          <LazyProjectGroupNameDialog
            open={open}
            title={label}
            description={t(
              'auto.components.sidebar.NewProjectGroupButton.description',
              '创建一个项目组，把相关项目移入后，它们及新建的工作树都会显示在该组内。'
            )}
            initialName=""
            confirmLabel={t('auto.components.sidebar.NewProjectGroupButton.create', '创建')}
            onOpenChange={setOpen}
            onSubmit={handleSubmit}
          />
        </React.Suspense>
      ) : null}
    </>
  )
}
