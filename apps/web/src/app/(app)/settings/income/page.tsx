'use client'

import { Button } from '@/components/ui/Button'
import { BackIcon, IconButton } from '@/components/ui/IconButton'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { MonthStepper } from '@/components/ui/MonthStepper'
import { FormSkeleton } from '@/components/ui/Skeleton'
import { formatMonthName } from '@/lib/utils/format-month'
import { useIncomePage } from './use-income-page'

export default function IncomePage() {
  const {
    isLoading,
    month,
    isNextMonth,
    goToPreviousMonth,
    goToNextMonth,
    register,
    errors,
    onSubmit,
    isSaving,
    isDirty,
  } = useIncomePage()

  return (
    <main className="mx-auto flex min-h-screen max-w-[420px] flex-col gap-6 px-4 pb-28 pt-8 md:pb-10">
      <div className="flex items-center gap-3">
        <IconButton href="/">
          <BackIcon />
        </IconButton>
        <div>
          <h1 className="display-number text-[2rem] text-ink">Renda</h1>
          <p className="text-sm text-muted">
            É o teto do mês na Início. O mês seguinte começa com o mesmo valor, e você muda quando quiser.
          </p>
        </div>
      </div>

      <MonthStepper
        fullWidth
        label={formatMonthName(month)}
        onPrevious={goToPreviousMonth}
        onNext={goToNextMonth}
        canGoPrevious={isNextMonth}
        canGoNext={!isNextMonth}
      />

      {isLoading && <FormSkeleton />}

      {!isLoading && (
        <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
          <MoneyInput
            label={`Renda de ${formatMonthName(month)}`}
            error={errors.income?.message}
            {...register('income')}
          />
          <Button type="submit" className="mt-2" state={isSaving ? 'loading' : 'idle'} disabled={!isDirty}>
            Salvar
          </Button>
        </form>
      )}
    </main>
  )
}
