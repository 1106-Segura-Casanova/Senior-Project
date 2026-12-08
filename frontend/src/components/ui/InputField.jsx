// Purpose: Figma "Input Field" component. bold label over a 48px field.
import {useId} from "react";

export default function InputField({label, id, ...inputProps}){
    const generated = useId();
    const inputId = id ?? generated;

    return (
        <div className="field">
            <label className="field__label" htmlFor={inputId}>
                {label}
            </label>
            <input className="field__input" id={inputId} {...inputProps} />
        </div>
    );
}
