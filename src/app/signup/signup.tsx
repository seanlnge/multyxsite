"use client";

import React, { useState } from 'react';
import { api } from '~/trpc/react';
import { Card, CardContent, CardHeader } from '~/app/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import Link from 'next/link';
import { Textarea } from '../components/ui/textarea';

export function UserSetupFlow() {
    const [step, setStep] = useState(1);
    const [displayName, setDisplayName] = useState("");
    const [description, setDescription] = useState("Hello! Welcome to Multyx. This is my description.");
    const [loaded, setLoaded] = useState(true);

    const { mutate: updateProfile } = api.profile.updateProfile.useMutation({
        onSuccess: () => {
            setStep(prev => prev + 1);
            setLoaded(true);
        },
        onError: () => {
            setLoaded(true);
        }
    });

    const nextStep = () => {
        if(step == 3) {
            setLoaded(false);
            updateProfile({ displayName, description });
        } else {
            setStep(prev => prev + 1);
        }
    }
    const prevStep = () => setStep(prev => Math.min(0, prev - 1));

    return (<div className="flex justify-center items-center min-h-screen bg-[url(/gradient_dream.png)]">
        <Card className="w-full max-w-xl p-6">
            <CardHeader>
                <h1 className="text-xl font-bold">
                    {step === 1 && 'Welcome to Multyx!'}
                    {step === 2 && 'Set Up Your Profile'}
                    {step === 3 && 'Pick Your Display Name'}
                    {step === 4 && 'Setup Complete!'}
                </h1>
            </CardHeader>
            <CardContent>
                { !loaded && (<Spinner />)}
                {step === 1 && loaded && (
                    <div>
                        <p>We are excited to have you on board! Let's get started.</p>
                    </div>
                )}
                {step === 2 && loaded && (
                    <div>
                        <p>Learn how to upload and manage your multiplayer games.</p>
                    </div>
                )}
                {step === 3 && loaded && (
                    <div className="flex flex-col gap-8">
                        <div>
                            <p>What would you like to be called?</p>
                            <Input
                                type="text"
                                name="usename"
                                placeholder="Display Name"
                                value={displayName}
                                max={256}
                                onChange={e => setDisplayName(e.target.value)}
                            />
                        </div>
                        <div>
                            <p>Add a small description about yourself (optional)</p>
                            <Textarea
                                maxLength={4096}
                                placeholder="Your description"
                                value={description}
                                onChange={e => setDescription(e.target.value)}
                            />
                        </div>
                    </div>
                )}
                {step === 4 && loaded && (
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
                    <Link href="/profile">
                        <Button>Go to Dashboard</Button>
                    </Link>
                )}
            </div>
        </Card>
    </div>);
};
