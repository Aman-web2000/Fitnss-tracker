"use client";

import { startTransition, useActionState, type FormEvent } from "react";

/**
 * Like useActionState for a <form>, but dispatched from onSubmit so React
 * does NOT auto-reset the form afterwards. Use it for forms where a
 * validation error must keep what the user typed (long forms, pasted JSON).
 */
export function useFormAction<S>(action: (prev: Awaited<S>, form: FormData) => Promise<S>, initial: Awaited<S>) {
  const [state, dispatch, pending] = useActionState<S, FormData>(action, initial);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
  return [state, onSubmit, pending] as const;
}
