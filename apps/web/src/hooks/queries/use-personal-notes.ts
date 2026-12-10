import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { personalNoteSchema, personalNotesResponseSchema } from '@gastos/shared'
import { z } from 'zod'
import { apiRequest } from '@/lib/api-client'
import { personalNotesQueryString, type PersonalNoteFilter } from '@/lib/utils/personal-note-filter'
import type { PersonalNoteRequest } from '@/lib/utils/personal-note-form'

const PERSONAL_NOTES_QUERY_KEY = ['personal-notes']

export function usePersonalNotes(month: string, filter: PersonalNoteFilter) {
  const query = personalNotesQueryString(month, filter)
  return useQuery({
    queryKey: [...PERSONAL_NOTES_QUERY_KEY, query],
    queryFn: () => apiRequest(`/personal-notes?${query}`, { schema: personalNotesResponseSchema }),
    placeholderData: (previous) => (previous?.month === month ? previous : undefined),
  })
}

export function useSavePersonalNote() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string | null; input: PersonalNoteRequest }) =>
      apiRequest(id ? `/personal-notes/${id}` : '/personal-notes', {
        method: id ? 'PUT' : 'POST',
        body: input,
        schema: personalNoteSchema,
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: PERSONAL_NOTES_QUERY_KEY }),
  })
}

export function useTogglePersonalNotePaid() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, installmentNumber, paid }: { id: string; installmentNumber: number; paid: boolean }) =>
      apiRequest(`/personal-notes/${id}/payment`, {
        method: 'PATCH',
        body: { installmentNumber, paid },
        schema: personalNoteSchema,
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: PERSONAL_NOTES_QUERY_KEY }),
  })
}

export function useDeletePersonalNote() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiRequest(`/personal-notes/${id}`, { method: 'DELETE', schema: z.null() }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: PERSONAL_NOTES_QUERY_KEY }),
  })
}
