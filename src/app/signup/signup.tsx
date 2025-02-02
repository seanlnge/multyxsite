"use client";

import React, { useState } from 'react';
//import { api } from '~/trpc/server';
import { Card, CardContent, CardHeader } from '@/components/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function UserSetupFlow() {
    const [step, setStep] = useState(1);
    const [username, setUsername] = useState("");
    const [loaded, setLoaded] = useState(true);

    const nextStep = () => {
        /* if(step == 2) {
            setLoaded(false);
            api.profile.setUsername({ username }).then(() => setLoaded(true));
        } */
        setStep(prev => prev + 1);
    }
    const prevStep = () => setStep(prev => prev - 1);

    return (<div className="flex justify-center items-center min-h-screen">
        <Card className="w-full max-w-xl p-6">
            <CardHeader>
                <h1 className="text-xl font-bold">
                    {step === 1 && 'Welcome to Multyx!'}
                    {step === 2 && 'Set Up Your Profile'}
                    {step === 3 && 'Game Upload Tutorial'}
                    {step === 4 && 'Setup Complete!'}
                </h1>
            </CardHeader>
            <CardContent>
                {step === 1 && (
                    <div>
                        <p>We are excited to have you on board! Let's get started.</p>
                    </div>
                )}
                {step === 2 && (
                    <div>
                        <p>What would you like to be called?</p>
                        <Input
                            type="text"
                            name="usename"
                            placeholder="Display Name"
                            value={username}
                            onChange={e => setUsername(e.target.value)}
                        />
                    </div>
                )}
                {step === 3 && (
                    <div>
                        <p>Learn how to upload and manage your multiplayer games.</p>
                    </div>
                )}
                {step === 4 && (
                    <div>
                        <p>You are all set! Head over to your dashboard to start exploring.</p>
                    </div>
                )}
            </CardContent>
            <div className="flex justify-between mt-4">
                {step > 1 && (
                    <Button variant="outline" onClick={prevStep}>Back</Button>
                )}
                {step < 4 ? (
                    <Button onClick={nextStep}>Next</Button>
                ) : (
                    <Button ref="/dashboard">Go to Dashboard</Button>
                )}
            </div>
        </Card>
    </div>);
};
