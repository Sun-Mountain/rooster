"use client";

import { Dispatch, SetStateAction, SubmitEvent, useState } from "react";
import Button from "@/components/.ui/Button";
import ModalComponent from "@/components/.ui/Modal";
import { DoNotDisturbOnTotalSilence } from "@mui/icons-material";

interface DeactivateProfileModalProps {
  setIsLoading: Dispatch<SetStateAction<boolean>>;
  userId?: string;
}

const DeactivateProfileModal = ({ setIsLoading, userId }: DeactivateProfileModalProps) => {
  const [closeOnAction, setCloseOnAction] = useState(false);

  const resetCloseOnAction = () => {
    setTimeout(() => {
      setCloseOnAction(false);
    }, 500);
  }

  const deactivateProfileBtn = <>
              <DoNotDisturbOnTotalSilence /> Deactivate Profile</>;

  const submitBtn = <Button className="danger" type="submit">Deactivate</Button>;

  return (
    <>
      <ModalComponent
        ariaTitle="Deactivate Profile"
        ariaDescription="Are you sure you want to deactivate your profile? This action cannot be undone."
        modalBtnContent={deactivateProfileBtn}
        modalHeader={<h2>Deactivate Profile</h2>}
        btnAction={submitBtn}
        closeOnAction={closeOnAction}
      >
        Boo
      </ModalComponent>
    </>
  )
};

export default DeactivateProfileModal;