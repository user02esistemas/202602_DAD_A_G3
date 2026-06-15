package com.perunec.backend.service;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {

    private final ObjectProvider<JavaMailSender> mailSender;

    public NotificationService(ObjectProvider<JavaMailSender> mailSender) {
        this.mailSender = mailSender;
    }

    public void sendOrderEvent(String email, String subject, String message) {
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null || email == null || email.isBlank()) {
            return;
        }

        SimpleMailMessage mail = new SimpleMailMessage();
        mail.setTo(email);
        mail.setSubject(subject);
        mail.setText(message);
        sender.send(mail);
    }
}
