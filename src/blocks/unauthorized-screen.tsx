import React from "react";

export const UnauthorizedPage = React.memo(() => {
    return (
        <main className="flex min-h-svh flex-col items-center justify-center gap-3 bg-background text-foreground">
        <h1 className="text-3xl font-bold">403</h1>
        <p className="text-muted-foreground">
            You do not have permission to access this page.
        </p>
        </main>
    )
})