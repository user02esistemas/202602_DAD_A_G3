package com.perunec.backend.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.perunec.backend.dto.UserCreateRequestDto;
import com.perunec.backend.dto.UserResponseDto;
import com.perunec.backend.dto.UserUpdateRequestDto;
import com.perunec.backend.entity.Role;
import com.perunec.backend.entity.User;
import com.perunec.backend.repository.RoleRepository;
import com.perunec.backend.repository.UserRepository;

@Service
public class UserService {

    private static final int DEFAULT_PAGE_SIZE = 10;

    private final UserRepository userRepository;

    private final RoleRepository roleRepository;

    private final PasswordEncoder passwordEncoder;

    public UserService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public Page<UserResponseDto> findAll(
            int page
    ) {

        Pageable pageable = PageRequest.of(
                page,
                DEFAULT_PAGE_SIZE,
                Sort.by("id").ascending()
        );

        return userRepository
                .findAll(pageable)
                .map(user ->
                        new UserResponseDto(
                                user.getId(),
                                user.getFirstName(),
                                user.getLastName(),
                                user.getEmail(),
                                user.getRole().getId(),
                                user.getRole().getName(),
                                user.getActive(),
                                user.getPhone(),
                                user.getDni()
                        )
                );
    }

    public java.util.List<UserResponseDto> findAllList() {
        return userRepository.findAll(Sort.by("id").ascending())
                .stream()
                .map(user -> new UserResponseDto(
                        user.getId(),
                        user.getFirstName(),
                        user.getLastName(),
                        user.getEmail(),
                        user.getRole().getId(),
                        user.getRole().getName(),
                        user.getActive(),
                        user.getPhone(),
                        user.getDni()
                ))
                .toList();
    }

    public UserResponseDto create(
            UserCreateRequestDto dto
    ) {

        if (
                userRepository.existsByEmail(
                        dto.getEmail()
                )
        ) {
            throw new RuntimeException(
                    "El correo ya existe"
            );
        }

        Role role =
                roleRepository.findById(
                        dto.getRoleId()
                )
                .orElseThrow(
                        () -> new RuntimeException(
                                "Rol no encontrado"
                        )
                );

        User user = new User();

        user.setFirstName(
                dto.getFirstName()
        );

        user.setLastName(
                dto.getLastName()
        );

        user.setEmail(
                dto.getEmail()
        );

        user.setPasswordHash(
                passwordEncoder.encode(
                        dto.getPassword()
                )
        );

        user.setActive(true);

        user.setRole(role);

        user.setPhone(dto.getPhone());

        User savedUser =
                userRepository.save(user);

        return new UserResponseDto(
                savedUser.getId(),
                savedUser.getFirstName(),
                savedUser.getLastName(),
                savedUser.getEmail(),
                savedUser.getRole().getId(),
                savedUser.getRole().getName(),
                savedUser.getActive(),
                savedUser.getPhone(),
                savedUser.getDni()
        );
    }

    public UserResponseDto update(
            Long id,
            UserUpdateRequestDto dto
    ) {

        User user = userRepository
                .findById(id)
                .orElseThrow(
                        () -> new RuntimeException(
                                "Usuario no encontrado"
                        )
                );

        userRepository.findByEmail(dto.getEmail())
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new RuntimeException(
                            "El correo ya existe"
                    );
                });

        if (dto.getDni() != null && !dto.getDni().trim().isEmpty()) {
            userRepository.findByDni(dto.getDni().trim())
                    .filter(existing -> !existing.getId().equals(id))
                    .ifPresent(existing -> {
                        throw new RuntimeException(
                                "El DNI ya está registrado por otro usuario"
                        );
                    });
        }

        Role role =
                roleRepository.findById(
                        dto.getRoleId()
                )
                .orElseThrow(
                        () -> new RuntimeException(
                                "Rol no encontrado"
                        )
                );

        user.setFirstName(
                dto.getFirstName()
        );

        user.setLastName(
                dto.getLastName()
        );

        user.setEmail(
                dto.getEmail()
        );

        if (dto.getPassword() != null && !dto.getPassword().isEmpty()) {
            user.setPasswordHash(
                    passwordEncoder.encode(
                            dto.getPassword()
                    )
            );
        }

        user.setRole(role);

        user.setPhone(dto.getPhone());
        user.setDni(dto.getDni());

        User savedUser =
                userRepository.save(user);

        return new UserResponseDto(
                savedUser.getId(),
                savedUser.getFirstName(),
                savedUser.getLastName(),
                savedUser.getEmail(),
                savedUser.getRole().getId(),
                savedUser.getRole().getName(),
                savedUser.getActive(),
                savedUser.getPhone(),
                savedUser.getDni()
        );
    }

    public UserResponseDto deactivate(
            Long id
    ) {

        User user = userRepository
                .findById(id)
                .orElseThrow(
                        () -> new RuntimeException(
                                "Usuario no encontrado"
                        )
                );

        user.setActive(false);

        User savedUser =
                userRepository.save(user);

        return new UserResponseDto(
                savedUser.getId(),
                savedUser.getFirstName(),
                savedUser.getLastName(),
                savedUser.getEmail(),
                savedUser.getRole().getId(),
                savedUser.getRole().getName(),
                savedUser.getActive(),
                savedUser.getPhone(),
                savedUser.getDni()
        );
    }

    public UserResponseDto activate(
            Long id
    ) {

        User user = userRepository
                .findById(id)
                .orElseThrow(
                        () -> new RuntimeException(
                                "Usuario no encontrado"
                        )
                );

        user.setActive(true);

        User savedUser =
                userRepository.save(user);

        return new UserResponseDto(
                savedUser.getId(),
                savedUser.getFirstName(),
                savedUser.getLastName(),
                savedUser.getEmail(),
                savedUser.getRole().getId(),
                savedUser.getRole().getName(),
                savedUser.getActive(),
                savedUser.getPhone(),
                savedUser.getDni()
        );
    }

    public java.util.List<UserResponseDto> findByRoleName(
            String roleName
    ) {
        return userRepository.findByRoleNameAndActiveTrue(roleName).stream()
                .map(user ->
                        new UserResponseDto(
                                user.getId(),
                                user.getFirstName(),
                                user.getLastName(),
                                user.getEmail(),
                                user.getRole().getId(),
                                user.getRole().getName(),
                                user.getActive(),
                                user.getPhone(),
                                user.getDni()
                        )
                )
                .toList();
    }
}