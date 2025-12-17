"use client";

import React, { createContext, useContext } from "react";

const ValueOwnerNodeIdContext = createContext<string | undefined>(undefined);

export function ValueOwnerProvider({
    ownerNodeId,
    children,
}: {
    ownerNodeId?: string;
    children: React.ReactNode;
}) {
    const parentOwnerNodeId = useContext(ValueOwnerNodeIdContext);
    const effective = ownerNodeId ?? parentOwnerNodeId;
    return (
        <ValueOwnerNodeIdContext.Provider value={effective}>
            {children}
        </ValueOwnerNodeIdContext.Provider>
    );
}

export function useValueOwnerNodeId() {
    return useContext(ValueOwnerNodeIdContext);
}