// Purpose: candidate details form

import {useEffect, useState} from "react";
import InputField from "../ui/InputField";
import Button from "../ui/Button";

export default function DetailsModal({defaultName = "", defaultEmail = "", onSkip, onSubmit}){
    const [fullName, setFullName] = useState(defaultName);
    const [email, setEmail] = useState(defaultEmail);
    const [phone, setPhone] = useState("");

    useEffect(() => {
        function onKeyDown(event){
            if (event.key === "Escape") onSkip();
        }
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [onSkip]);

    return(
        <div className="scrim" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onSkip()}>
            <form
                className="modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="details-title"
                onSubmit={(event) => {
                    event.preventDefault();
                    onSubmit({ fullName, email, phone });
                }}
            >
                <div className="modal__header">
                    <h2 className="modal__title" id="details-title">
                        Before you submit
                    </h2>
                    <p className="modal__sub">Add your details to save results.</p>
                </div>

                <InputField
                    label="Full name"
                    type="text"
                    placeholder="e.g. Antoine-Henri Jomini"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    autoFocus
                />
                <InputField
                    label="Email"
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                />
                <InputField
                    label="Phone number"
                    type="tel"
                    placeholder="(555) 123-4567"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                />

                <div className="modal__actions">
                    <Button variant="ghost" onClick={onSkip}>
                        Skip
                    </Button>
                    <Button variant="accent" type="submit" style={{ height: "auto", padding: "12px 24px" }}>
                        Submit
                    </Button>
                </div>
            </form>
        </div>
    );
}
